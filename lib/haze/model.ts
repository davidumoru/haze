export type Point = [number, number]
export type Channel = "rgb" | "r" | "g" | "b"
export type Curves = Record<Channel, Point[]>

export type Haze = {
  photo: string
  curves: Curves
  hue: number
  sat: number
  lit: number
  fill: string
  fillMode: number
  fillOp: number
  gauss: number
  motion: number
  mAng: number
  grain: number
  gSize: number
  mono: boolean
  tex: number
  texMode: number
  texOp: number
  texScale: number
  fade: number
  aspect: Aspect
  zoom: number
  rot: number
  ox: number
  oy: number
  look: string
  lookSig: string
}

export const MODES = [
  "Normal",
  "Multiply",
  "Screen",
  "Overlay",
  "Soft light",
  "Hard light",
  "Color dodge",
  "Color burn",
  "Darken",
  "Lighten",
  "Difference",
  "Exclusion",
  "Hue",
  "Saturation",
  "Color",
  "Luminosity",
] as const

export const TEXTURE_MODES = [3, 4, 1, 2, 5]

export const TEXTURES = ["None", "Halftone", "Paper", "Grunge"] as const

export const ASPECTS = {
  "4:5": 0.8,
  "9:16": 0.5625,
  "1:1": 1,
  "3:4": 0.75,
  "16:9": 16 / 9,
} as const
export type Aspect = keyof typeof ASPECTS

export const SAMPLES = [
  { id: "dogwood", src: "/samples/dogwood.jpg", name: "Dogwood" },
  { id: "cosmos", src: "/samples/cosmos.jpg", name: "Cosmos" },
  { id: "blossom-sky", src: "/samples/blossom-sky.jpg", name: "Blossom & sky" },
  { id: "torp", src: "/samples/torp.jpg", name: "Double blossom" },
  { id: "tulips", src: "/samples/tulips.jpg", name: "Tulips" },
  { id: "grass", src: "/samples/grass.jpg", name: "Grass" },
  { id: "countryside", src: "/samples/countryside.jpg", name: "Countryside" },
]

export const CHANNELS: Record<Channel, { label: string; color: string }> = {
  rgb: { label: "RGB", color: "" },
  r: { label: "Red", color: "#e5484d" },
  g: { label: "Green", color: "#30a46c" },
  b: { label: "Blue", color: "#3e63dd" },
}

export const IDENTITY: Point[] = [
  [0, 0],
  [1, 1],
]

export const BASE: Haze = {
  photo: "dogwood",
  curves: { rgb: IDENTITY, r: IDENTITY, g: IDENTITY, b: IDENTITY },
  hue: 0,
  sat: 0,
  lit: 0,
  fill: "#ff3fa4",
  fillMode: 0,
  fillOp: 0,
  gauss: 0,
  motion: 0,
  mAng: 0,
  grain: 0,
  gSize: 1.4,
  mono: true,
  tex: 0,
  texMode: 3,
  texOp: 40,
  texScale: 1,
  fade: 0,
  aspect: "4:5",
  zoom: 1,
  rot: 0,
  ox: 0,
  oy: 0,
  look: "",
  lookSig: "",
}

export const PRESETS: Record<string, Partial<Haze>> = {
  Dogwood: {
    curves: {
      rgb: [
        [0, 0.15],
        [0.4, 0.7],
        [1, 1],
      ],
      r: IDENTITY,
      g: [
        [0, 0],
        [0.55, 0.48],
        [1, 1],
      ],
      b: [
        [0, 0.05],
        [0.5, 0.55],
        [1, 1],
      ],
    },
    hue: -20,
    sat: 32,
    fill: "#ff2e9a",
    fillMode: 14,
    fillOp: 40,
    gauss: 1,
    motion: 2,
    mAng: 20,
    grain: 12,
    gSize: 1.3,
    tex: 1,
    texMode: 0,
    texOp: 50,
    fade: 8,
  },
  Lido: {
    curves: {
      rgb: IDENTITY,
      r: [
        [0, 0.42],
        [0.6, 0.86],
        [1, 1],
      ],
      g: [
        [0, 0],
        [0.2, 0.08],
        [0.4, 0.78],
        [1, 0.97],
      ],
      b: [
        [0, 0],
        [0.2, 0.12],
        [0.5, 0.84],
        [1, 1],
      ],
    },
    sat: 12,
    gauss: 14,
    grain: 24,
    gSize: 1.3,
    mono: false,
  },
  Apricot: {
    curves: {
      rgb: [
        [0, 0],
        [0.5, 0.46],
        [1, 1],
      ],
      r: [
        [0, 0.4],
        [0.12, 0.84],
        [1, 0.9],
      ],
      g: [
        [0, 0.18],
        [0.2, 0.32],
        [0.45, 0.85],
        [1, 0.92],
      ],
      b: [
        [0, 0.14],
        [0.2, 0.2],
        [0.6, 0.86],
        [1, 0.9],
      ],
    },
    hue: 6,
    sat: 10,
    gauss: 14,
    grain: 12,
    gSize: 1.2,
    mono: false,
    fade: 8,
  },
  Meadow: {
    curves: {
      rgb: [
        [0, 0],
        [0.3, 0.15],
        [0.7, 0.9],
        [1, 1],
      ],
      r: [
        [0, 0.08],
        [0.5, 0.56],
        [1, 1],
      ],
      g: IDENTITY,
      b: [
        [0, 0],
        [1, 0.6],
      ],
    },
    sat: 20,
    gauss: 3,
    motion: 22,
    grain: 60,
    gSize: 1.5,
    mono: false,
  },
  Valley: {
    curves: {
      rgb: [
        [0, 0.03],
        [0.2, 0.28],
        [0.6, 0.74],
        [1, 1],
      ],
      r: [
        [0, 0],
        [0.35, 0.4],
        [1, 0.86],
      ],
      g: [
        [0, 0.05],
        [0.3, 0.42],
        [1, 0.94],
      ],
      b: [
        [0, 0],
        [0.35, 0.05],
        [0.8, 0.94],
        [1, 1],
      ],
    },
    sat: 25,
    fill: "#f4a970",
    fillMode: 4,
    fillOp: 25,
    gauss: 13,
    motion: 4,
    mAng: -12,
    grain: 17,
    gSize: 1.2,
    mono: false,
  },
}

const FRAMING = ["photo", "aspect", "zoom", "rot", "ox", "oy"] as const
const UNTRACKED = [...FRAMING, "look", "lookSig"] as const

export function signature(state: Haze) {
  const rest: Partial<Haze> = { ...state }
  for (const key of UNTRACKED) delete rest[key]
  return JSON.stringify(rest)
}

function framing(state: Haze) {
  return Object.fromEntries(FRAMING.map((key) => [key, state[key]])) as Pick<Haze, (typeof FRAMING)[number]>
}

export function applyLook(state: Haze, look: string): Haze {
  const next: Haze = { ...structuredClone(BASE), ...framing(state), ...structuredClone(PRESETS[look]) }
  next.look = look
  next.lookSig = signature(next)
  return next
}

export function isEdited(state: Haze) {
  return Boolean(state.look) && signature(state) !== state.lookSig
}

export function spline(points: Point[]) {
  const p = [...points].sort((a, b) => a[0] - b[0])
  const n = p.length
  const x = p.map((q) => q[0])
  const y = p.map((q) => q[1])
  const m: number[] = new Array(n).fill(0)
  if (n > 2) {
    const a: number[] = []
    const b: number[] = []
    const c: number[] = []
    const d: number[] = []
    for (let i = 1; i < n - 1; i++) {
      const h0 = x[i] - x[i - 1]
      const h1 = x[i + 1] - x[i]
      a.push(h0)
      b.push(2 * (h0 + h1))
      c.push(h1)
      d.push(6 * ((y[i + 1] - y[i]) / h1 - (y[i] - y[i - 1]) / h0))
    }
    for (let i = 1; i < b.length; i++) {
      const w = a[i] / b[i - 1]
      b[i] -= w * c[i - 1]
      d[i] -= w * d[i - 1]
    }
    for (let i = b.length - 1; i >= 0; i--) {
      m[i + 1] = (d[i] - (i < b.length - 1 ? c[i] * m[i + 2] : 0)) / b[i]
    }
  }
  return (t: number) => {
    if (t <= x[0]) return y[0]
    if (t >= x[n - 1]) return y[n - 1]
    let i = 0
    while (t > x[i + 1]) i++
    const h = x[i + 1] - x[i]
    const A = (x[i + 1] - t) / h
    const B = (t - x[i]) / h
    const v =
      A * y[i] + B * y[i + 1] + (((A ** 3 - A) * m[i] + (B ** 3 - B) * m[i + 1]) * h * h) / 6
    return Math.min(1, Math.max(0, v))
  }
}

export function curvesLut(curves: Curves) {
  const master = spline(curves.rgb)
  const r = spline(curves.r)
  const g = spline(curves.g)
  const b = spline(curves.b)
  const data = new Uint8Array(1024)
  for (let i = 0; i < 256; i++) {
    const m = master(i / 255)
    data[i * 4] = r(m) * 255
    data[i * 4 + 1] = g(m) * 255
    data[i * 4 + 2] = b(m) * 255
    data[i * 4 + 3] = m * 255
  }
  return data
}

export function isIdentity(points: Point[]) {
  return (
    points.length === 2 &&
    points[0][0] === 0 &&
    points[0][1] === 0 &&
    points[1][0] === 1 &&
    points[1][1] === 1
  )
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a)

export function wildCurve(inner: number): Point[] {
  const xs = Array.from({ length: inner }, () => rnd(0.1, 0.9)).sort()
  return [[0, rnd(0, 0.35)], ...xs.map((x): Point => [x, rnd(0, 1)]), [1, rnd(0.6, 1)]]
}

export function shuffleCurve(channel: Channel) {
  return wildCurve(channel === "rgb" ? 2 : Math.ceil(rnd(1, 3)))
}

export function goCrazy(state: Haze): Haze {
  const hex = () => Math.floor(rnd(30, 255)).toString(16).padStart(2, "0")
  return {
    ...state,
    curves: {
      rgb: shuffleCurve("rgb"),
      r: shuffleCurve("r"),
      g: shuffleCurve("g"),
      b: shuffleCurve("b"),
    },
    hue: Math.round(rnd(-180, 180)),
    sat: Math.round(rnd(10, 60)),
    lit: 0,
    fill: `#${hex()}${hex()}${hex()}`,
    fillMode: [14, 12, 3, 4, 1, 2, 9, 11, 10][Math.floor(rnd(0, 9))],
    fillOp: Math.round(rnd(25, 70)),
  }
}

export function freshState(): Haze {
  return applyLook({ ...BASE, zoom: 1.3, ox: -0.05 }, "Dogwood")
}

const STORAGE_KEY = "haze.v1"

export function loadState(): Haze {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return freshState()
    const saved = JSON.parse(raw)
    if (!saved?.curves) return freshState()
    const state: Haze = { ...structuredClone(BASE), ...saved }
    if (!SAMPLES.some((s) => s.id === state.photo)) state.photo = "dogwood"
    if (!(state.aspect in ASPECTS)) state.aspect = "4:5"
    return state
  } catch {
    return freshState()
  }
}

export function saveState(state: Haze) {
  try {
    const stored = state.photo === "upload" ? { ...state, photo: "dogwood" } : state
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
  } catch {}
}
