"use client"

import { Button } from "@ui-sdk/react/button"
import { FileInputDropzone } from "@ui-sdk/react/file-input"
import { useCallback, useEffect, useRef, useState, type RefObject } from "react"
import { ASPECTS } from "@/lib/haze/model"
import { createRenderer, type Renderer } from "@/lib/haze/renderer"
import type { HazeStore } from "./use-haze"
import { EyeIcon } from "./icons"

type StageProps = {
  haze: HazeStore
  photoSrc: string | null
  rendererRef: RefObject<Renderer | null>
  onPhotoError: () => void
}

const clampZoom = (z: number) => Math.min(5, Math.max(1, z))

export function Stage({ haze, photoSrc, rendererRef, onPhotoError }: StageProps) {
  const { state, latestRef, set, commit } = haze
  const stageRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sizeRef = useRef({ w: 0, h: 0 })
  const frameRef = useRef(0)
  const comparingRef = useRef(false)
  const pointersRef = useRef(new Map<number, [number, number]>())
  const pinchRef = useRef({ distance: 0, zoom: 1 })
  const [compare, setCompare] = useState(false)
  const [failed, setFailed] = useState(false)

  const paint = useCallback(() => {
    if (frameRef.current) return
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0
      rendererRef.current?.render(latestRef.current, comparingRef.current)
    })
  }, [latestRef, rendererRef])

  const fit = useCallback(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    const gl = rendererRef.current
    if (!stage || !canvas || !gl) return
    const style = getComputedStyle(stage)
    const aspect = ASPECTS[latestRef.current.aspect] ?? 0.8
    const width =
      stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 16
    const height =
      stage.clientHeight -
      parseFloat(style.paddingTop) -
      parseFloat(style.paddingBottom) -
      parseFloat(style.rowGap || "0") -
      (barRef.current?.offsetHeight ?? 0) -
      16
    const w = Math.max(80, Math.min(width, height * aspect))
    const h = w / aspect
    sizeRef.current = { w, h }
    canvas.style.width = `${w}px`
    canvas.style.height = `${h}px`
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const scale = dpr * Math.min(1, 1600 / Math.max(w * dpr, h * dpr))
    gl.resize(Math.round(w * scale), Math.round(h * scale))
    paint()
  }, [latestRef, rendererRef, paint])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = createRenderer(canvas)
    if (!gl) {
      queueMicrotask(() => setFailed(true))
      return
    }
    rendererRef.current = gl
    gl.setCurves(latestRef.current.curves)
    fit()
    const observer = new ResizeObserver(fit)
    if (stageRef.current) observer.observe(stageRef.current)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frameRef.current)
      frameRef.current = 0
      rendererRef.current = null
    }
  }, [latestRef, rendererRef, fit])

  useEffect(() => {
    rendererRef.current?.setCurves(state.curves)
    paint()
  }, [state.curves, rendererRef, paint])

  useEffect(() => {
    fit()
  }, [state.aspect, fit])

  useEffect(() => {
    paint()
  }, [state, paint])

  useEffect(() => {
    if (!photoSrc) return
    let live = true
    const image = new Image()
    image.onload = () => {
      if (!live || !rendererRef.current) return
      rendererRef.current.setImage(image)
      paint()
    }
    image.onerror = () => {
      if (live) onPhotoError()
    }
    image.src = photoSrc
    return () => {
      live = false
    }
  }, [photoSrc, rendererRef, paint, onPhotoError])

  useEffect(() => {
    comparingRef.current = compare
    paint()
  }, [compare, paint])

  useEffect(() => {
    const typing = () => {
      const el = document.activeElement
      return el instanceof HTMLInputElement && el.type !== "range"
    }
    const down = (e: KeyboardEvent) => {
      if (e.key === "\\" && !e.metaKey && !e.ctrlKey && !typing()) {
        e.preventDefault()
        setCompare(true)
      }
    }
    const up = (e: KeyboardEvent) => {
      if (e.key === "\\") setCompare(false)
    }
    const blur = () => setCompare(false)
    addEventListener("keydown", down)
    addEventListener("keyup", up)
    addEventListener("blur", blur)
    return () => {
      removeEventListener("keydown", down)
      removeEventListener("keyup", up)
      removeEventListener("blur", blur)
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let timer = 0
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      set({ zoom: clampZoom(latestRef.current.zoom * Math.exp(-e.deltaY * 0.0015)) })
      clearTimeout(timer)
      timer = window.setTimeout(() => commit(), 300)
    }
    canvas.addEventListener("wheel", wheel, { passive: false })
    return () => {
      canvas.removeEventListener("wheel", wheel)
      clearTimeout(timer)
    }
  }, [latestRef, set, commit])

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const pointers = pointersRef.current
    pointers.set(e.pointerId, [e.clientX, e.clientY])
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()]
      pinchRef.current = {
        distance: Math.hypot(a[0] - b[0], a[1] - b[1]),
        zoom: latestRef.current.zoom,
      }
    }
  }

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pointers = pointersRef.current
    const last = pointers.get(e.pointerId)
    const gl = rendererRef.current
    if (!last || !gl) return
    const dx = e.clientX - last[0]
    const dy = e.clientY - last[1]
    pointers.set(e.pointerId, [e.clientX, e.clientY])
    const s = latestRef.current
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()]
      const distance = Math.hypot(a[0] - b[0], a[1] - b[1])
      const pinch = pinchRef.current
      set({ zoom: clampZoom((pinch.zoom * distance) / pinch.distance) })
      return
    }
    const { w, h } = sizeRef.current
    const k = s.zoom * Math.max(1, w / h / gl.sourceAspect)
    const r = (-s.rot * Math.PI) / 180
    const ux = dx / h
    const uy = -dy / h
    const rx = Math.cos(r) * ux - Math.sin(r) * uy
    const ry = Math.sin(r) * ux + Math.cos(r) * uy
    set({ ox: s.ox + rx / k / gl.sourceAspect, oy: s.oy + ry / k })
  }

  const onPointerEnd = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pointers = pointersRef.current
    if (pointers.delete(e.pointerId) && pointers.size === 0) commit()
  }

  const release = () => setCompare(false)

  return (
    <div ref={stageRef} data-name="stage">
      {failed ? (
        <p data-name="stage-error">
          WebGL is needed for the live preview and isn’t available in this browser.
        </p>
      ) : (
        <div data-name="frame" data-compare={compare ? "" : undefined}>
          <canvas
            ref={canvasRef}
            role="img"
            aria-label="Live preview of the background"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
          />
          <span data-name="badge" aria-hidden="true">
            Original
          </span>
        </div>
      )}
      <div ref={barRef} data-name="stage-bar">
        <Button
          data-name="compare"
          aria-keyshortcuts="Backslash"
          aria-describedby="stage-hint"
          aria-pressed={compare}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            setCompare(true)
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onLostPointerCapture={release}
          onKeyDown={(e) => {
            if (e.key === " " || e.key === "Enter") {
              e.preventDefault()
              setCompare(true)
            }
          }}
          onKeyUp={(e) => {
            if (e.key === " " || e.key === "Enter") setCompare(false)
          }}
          onContextMenu={(e) => e.preventDefault()}
          onClick={(_, { source }) => {
            if (source !== "agent") return
            setCompare(true)
            setTimeout(release, 1200)
          }}
        >
          <EyeIcon />
          <span>Hold to compare</span>
          <kbd aria-hidden="true">\</kbd>
        </Button>
        <p id="stage-hint" data-name="hint">
          Drag to move · scroll to zoom · double-click a slider to reset
        </p>
      </div>
      <FileInputDropzone target="document" data-name="drop">
        <p>Drop the photo to use it</p>
      </FileInputDropzone>
    </div>
  )
}
