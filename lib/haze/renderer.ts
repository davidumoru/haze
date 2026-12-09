import { TEXTURE_MODES, curvesLut, type Curves, type Haze } from "./model"

const VERTEX =
  "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}"
const HEAD = "precision highp float;varying vec2 v;uniform sampler2D t;"

const LIB = `
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 clipC(vec3 c){float l=lum(c);float n=min(min(c.r,c.g),c.b);float x=max(max(c.r,c.g),c.b);
 if(n<0.)c=l+(c-l)*l/(l-n+1e-5);if(x>1.)c=l+(c-l)*(1.-l)/(x-l+1e-5);return c;}
vec3 setLum(vec3 c,float l){return clipC(c+(l-lum(c)));}
float satv(vec3 c){return max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b);}
vec3 setSat(vec3 c,float s){float mx=max(max(c.r,c.g),c.b),mn=min(min(c.r,c.g),c.b);return mx>mn?(c-mn)*s/(mx-mn):vec3(0.);}
vec3 ovl(vec3 b,vec3 s){return mix(2.*b*s,1.-2.*(1.-b)*(1.-s),step(.5,b));}
vec3 blend(vec3 b,vec3 s,int m){
 if(m==1)return b*s; if(m==2)return 1.-(1.-b)*(1.-s); if(m==3)return ovl(b,s);
 if(m==4){vec3 d=mix(((16.*b-12.)*b+4.)*b,sqrt(b),step(.25,b));return mix(b-(1.-2.*s)*b*(1.-b),b+(2.*s-1.)*(d-b),step(.5,s));}
 if(m==5)return ovl(s,b); if(m==6)return min(vec3(1.),b/max(1.-s,1e-3)); if(m==7)return 1.-min(vec3(1.),(1.-b)/max(s,1e-3));
 if(m==8)return min(b,s); if(m==9)return max(b,s); if(m==10)return abs(b-s); if(m==11)return b+s-2.*b*s;
 if(m==12)return setLum(setSat(s,satv(b)),lum(b)); if(m==13)return setLum(setSat(b,satv(s)),lum(b));
 if(m==14)return setLum(s,lum(b)); if(m==15)return setLum(b,lum(s)); return s;}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s/.97;}
`

const FRAGMENTS = {
  crop:
    HEAD +
    `uniform float oa,sa,zm,rt;uniform vec2 off;
void main(){vec2 p=(v-.5)*vec2(oa,1.);float c=cos(rt),s=sin(rt);p=mat2(c,s,-s,c)*p;
 p/=zm*max(1.,oa/sa);vec2 u=p/vec2(sa,1.)+.5-off;u=1.-abs(1.-mod(u,2.));gl_FragColor=vec4(texture2D(t,u).rgb,1.);}`,
  color:
    HEAD +
    LIB +
    `uniform sampler2D lut;uniform float hu,sa,li,fo,nl;uniform vec3 fc;uniform int fm;
vec3 rgb2hsl(vec3 c){float mx=max(max(c.r,c.g),c.b),mn=min(min(c.r,c.g),c.b),l=(mx+mn)*.5,d=mx-mn,h=0.,s=0.;
 if(d>1e-5){s=d/(1.-abs(2.*l-1.)+1e-5);if(mx==c.r)h=mod((c.g-c.b)/d,6.);else if(mx==c.g)h=(c.b-c.r)/d+2.;else h=(c.r-c.g)/d+4.;h/=6.;}
 return vec3(h,s,l);}
vec3 hsl2rgb(vec3 h){vec3 k=clamp(abs(mod(h.x*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);return h.z+h.y*(k-.5)*(1.-abs(2.*h.z-1.));}
vec2 at(float x){return vec2(x*255./256.+.5/256.,.5);}
void main(){vec3 c=texture2D(t,v).rgb;
 if(nl<.5)c=vec3(texture2D(lut,at(c.r)).r,texture2D(lut,at(c.g)).g,texture2D(lut,at(c.b)).b);
 vec3 h=rgb2hsl(c);h.x=fract(h.x+hu);h.y=clamp(sa>0.?h.y+(1.-h.y)*h.y*sa*1.6:h.y*(1.+sa),0.,1.);c=hsl2rgb(h);
 c=li>0.?mix(c,vec3(1.),li):c*(1.+li);
 c=mix(c,clamp(blend(c,fc,fm),0.,1.),fo);gl_FragColor=vec4(c,1.);}`,
  gauss:
    HEAD +
    `uniform vec2 d;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-12;i<=12;i++){float k=exp(-float(i*i)/32.);s+=k*texture2D(t,v+d*float(i)).rgb;w+=k;}gl_FragColor=vec4(s/w,1.);}`,
  motion:
    HEAD +
    `uniform vec2 d;void main(){vec3 s=vec3(0.);for(int i=0;i<=32;i++){s+=texture2D(t,v+d*(float(i)/32.-.5)).rgb;}gl_FragColor=vec4(s/33.,1.);}`,
  finish:
    HEAD +
    LIB +
    `uniform float gr,gs,mo,un,ty,tm,to,ts,fa,seed;
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c)*p;}
float gauss(vec2 p){return (h12(p)+h12(p+71.3)+h12(p+143.7)+h12(p+211.9)-2.)*1.732;}
void main(){vec3 c=texture2D(t,v).rgb;vec2 fc=gl_FragCoord.xy;
 vec2 g=floor(fc/(gs*un))+seed;
 vec3 n=mo>.5?vec3(gauss(g)):vec3(gauss(g),gauss(g+400.),gauss(g+800.));
 c=clamp(c+n*gr*.45,0.,1.);
 vec2 q=fc/(un*ts);float tv=.5;
 if(ty>.5&&ty<1.5){float cell=6.5;vec2 r=rot(q,.785)/cell;vec2 f=fract(r)-.5;float L=lum(c);
  float rad=sqrt(clamp(1.-L,0.,1.))*.62;float aa=1.2/cell;float dt=1.-smoothstep(rad-aa,rad+aa,length(f));tv=mix(.78,.18,dt);}
 else if(ty>1.5&&ty<2.5){float f=fbm(q/240.);float fib=vn(rot(q,.3)*vec2(.55,.025));tv=.5+(f-.5)*.55+(fib-.5)*.35+(h12(floor(q))-.5)*.16;}
 else if(ty>2.5){float f=fbm(q/300.);float bl=smoothstep(.62,.8,fbm(q/110.+11.));float sp=step(.993,h12(floor(q/2.)));float dk=step(.993,h12(floor(q/2.)+7.));
  float sc=smoothstep(.82,1.,vn(vec2(q.x*.35,q.y*.004)));tv=.5+(f-.5)*.75-bl*.28+sp*.4-dk*.4+sc*.18+(h12(floor(q))-.5)*.2;}
 if(ty>.5)c=mix(c,clamp(blend(c,vec3(tv),int(tm)),0.,1.),to);
 c=mix(c,vec3(.97,.95,.96),fa);gl_FragColor=vec4(c,1.);}`,
}

type Pass = keyof typeof FRAGMENTS
type Uniforms = Record<string, WebGLUniformLocation | null>
type Target = { frame: WebGLFramebuffer; texture: WebGLTexture; width: number; height: number }

export type Renderer = ReturnType<typeof createRenderer>

const COMPARE = { hue: 0, sat: 0, lit: 0, fillOp: 0, gauss: 0, motion: 0, grain: 0, tex: 0, fade: 0 }

function hexToRgb(hex: string) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
}

export function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: false, antialias: false })
  if (!gl) return null

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? "shader failed")
    }
    return shader
  }

  const programs = {} as Record<Pass, { program: WebGLProgram; u: Uniforms }>
  for (const name of Object.keys(FRAGMENTS) as Pass[]) {
    const program = gl.createProgram()!
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX))
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENTS[name]))
    gl.bindAttribLocation(program, 0, "p")
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? "link failed")
    }
    const u: Uniforms = {}
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS)
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(program, i)!
      u[info.name] = gl.getUniformLocation(program, info.name)
    }
    programs[name] = { program, u }
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  const texture = (width: number, height: number) => {
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    return t
  }

  const target = (width: number, height: number): Target => {
    const t = texture(width, height)
    const frame = gl.createFramebuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
    return { frame, texture: t, width, height }
  }

  const free = (t?: Target | null) => {
    if (!t) return
    gl.deleteFramebuffer(t.frame)
    gl.deleteTexture(t.texture)
  }

  const lut = texture(256, 1)
  let source: WebGLTexture | null = null
  let sourceAspect = 1
  let screen: [Target, Target] | null = null

  const pass = (
    name: Pass,
    input: WebGLTexture,
    out: Target | null,
    width: number,
    height: number,
    set: (u: Uniforms) => void,
  ) => {
    const { program, u } = programs[name]
    gl.useProgram(program)
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.frame : null)
    gl.viewport(0, 0, width, height)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, input)
    gl.uniform1i(u.t, 0)
    set(u)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  const draw = (
    state: Haze,
    width: number,
    height: number,
    out: Target | null,
    [a, b]: [Target, Target],
    compare = false,
  ) => {
    if (!source) return
    const s = compare ? { ...state, ...COMPARE } : state
    const unit = width / 1080
    pass("crop", source, a, width, height, (u) => {
      gl.uniform1f(u.oa, width / height)
      gl.uniform1f(u.sa, sourceAspect)
      gl.uniform1f(u.zm, s.zoom)
      gl.uniform1f(u.rt, (s.rot * Math.PI) / 180)
      gl.uniform2f(u.off, s.ox, s.oy)
    })
    pass("color", a.texture, b, width, height, (u) => {
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, lut)
      gl.uniform1i(u.lut, 1)
      gl.uniform1f(u.nl, compare ? 1 : 0)
      gl.uniform1f(u.hu, s.hue / 360)
      gl.uniform1f(u.sa, s.sat / 100)
      gl.uniform1f(u.li, s.lit / 100)
      gl.uniform3fv(u.fc, hexToRgb(s.fill))
      gl.uniform1i(u.fm, s.fillMode)
      gl.uniform1f(u.fo, s.fillOp / 100)
    })
    const step = ((s.gauss / 100) * width) / 12
    pass("gauss", b.texture, a, width, height, (u) => gl.uniform2f(u.d, step / width, 0))
    pass("gauss", a.texture, b, width, height, (u) => gl.uniform2f(u.d, 0, step / height))
    const angle = (s.mAng * Math.PI) / 180
    const length = (s.motion / 100) * width
    pass("motion", b.texture, a, width, height, (u) =>
      gl.uniform2f(u.d, (Math.cos(angle) * length) / width, (Math.sin(angle) * length) / height),
    )
    pass("finish", a.texture, out, width, height, (u) => {
      gl.uniform1f(u.gr, s.grain / 100)
      gl.uniform1f(u.gs, s.gSize)
      gl.uniform1f(u.mo, s.mono ? 1 : 0)
      gl.uniform1f(u.un, unit)
      gl.uniform1f(u.ty, s.tex)
      gl.uniform1f(u.tm, TEXTURE_MODES[s.texMode] ?? 3)
      gl.uniform1f(u.to, s.texOp / 100)
      gl.uniform1f(u.ts, s.texScale)
      gl.uniform1f(u.fa, s.fade / 100)
      gl.uniform1f(u.seed, 17)
    })
  }

  return {
    get ready() {
      return source !== null
    },
    get sourceAspect() {
      return sourceAspect
    },
    setImage(image: HTMLImageElement) {
      const scale = Math.min(1, 2400 / Math.max(image.naturalWidth, image.naturalHeight))
      const c = document.createElement("canvas")
      c.width = Math.round(image.naturalWidth * scale)
      c.height = Math.round(image.naturalHeight * scale)
      c.getContext("2d")!.drawImage(image, 0, 0, c.width, c.height)
      if (source) gl.deleteTexture(source)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      source = texture(c.width, c.height)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      sourceAspect = c.width / c.height
    },
    setCurves(curves: Curves) {
      gl.bindTexture(gl.TEXTURE_2D, lut)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, curvesLut(curves))
    },
    resize(width: number, height: number) {
      if (canvas.width === width && canvas.height === height && screen) return
      canvas.width = width
      canvas.height = height
      free(screen?.[0])
      free(screen?.[1])
      screen = [target(width, height), target(width, height)]
    },
    render(state: Haze, compare: boolean) {
      if (screen) draw(state, canvas.width, canvas.height, null, screen, compare)
    },
    async exportPng(state: Haze, width: number, aspect: number) {
      const max = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number
      let w = width
      let h = Math.round(width / aspect)
      const k = Math.min(1, max / Math.max(w, h))
      w = Math.round(w * k)
      h = Math.round(h * k)
      const pair: [Target, Target] = [target(w, h), target(w, h)]
      const out = target(w, h)
      draw(state, w, h, out, pair)
      const pixels = new Uint8Array(w * h * 4)
      gl.bindFramebuffer(gl.FRAMEBUFFER, out.frame)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      free(pair[0])
      free(pair[1])
      free(out)
      const c = document.createElement("canvas")
      c.width = w
      c.height = h
      const ctx = c.getContext("2d")!
      const image = ctx.createImageData(w, h)
      const row = w * 4
      for (let y = 0; y < h; y++) {
        image.data.set(pixels.subarray((h - 1 - y) * row, (h - y) * row), y * row)
      }
      ctx.putImageData(image, 0, 0)
      const blob = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, "image/png"))
      if (!blob) throw new Error("Couldn't encode the PNG")
      return { blob, width: w }
    },
  }
}
