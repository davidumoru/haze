"use client"

import { useEffect, useRef, type CSSProperties } from "react"
import { CurvesPoint, CurvesRoot, CurvesSurface } from "@/components/curves/curves-parts"
import type { CurvesOptions } from "@/components/curves/curves"
import { CHANNELS, isIdentity, spline, type Channel, type Curves } from "@/lib/haze/model"

const SIZE = 560
const INK = "#3b0d2f"

function draw(canvas: HTMLCanvasElement, value: Curves, channel: Channel) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  const w = canvas.width
  const h = canvas.height
  ctx.clearRect(0, 0, w, h)
  ctx.strokeStyle = INK
  ctx.globalAlpha = 0.12
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let i = 1; i < 4; i++) {
    ctx.moveTo((i * w) / 4, 0)
    ctx.lineTo((i * w) / 4, h)
    ctx.moveTo(0, (i * h) / 4)
    ctx.lineTo(w, (i * h) / 4)
  }
  ctx.moveTo(0, h)
  ctx.lineTo(w, 0)
  ctx.stroke()

  const line = (key: Channel, alpha: number, width: number) => {
    const f = spline(value[key])
    ctx.globalAlpha = alpha
    ctx.strokeStyle = CHANNELS[key].color || INK
    ctx.lineWidth = width
    ctx.beginPath()
    for (let i = 0; i <= w; i += 2) ctx.lineTo(i, h - f(i / w) * h)
    ctx.stroke()
  }
  for (const key of ["r", "g", "b", "rgb"] as Channel[]) {
    if (key === channel || (key !== "rgb" && isIdentity(value[key]))) continue
    line(key, 0.35, 2)
  }
  line(channel, 1, 4)
}

type CurvesEditorProps = Required<Pick<CurvesOptions, "value" | "channel">> &
  Pick<CurvesOptions, "onValueChange" | "onValueCommit">

export function CurvesEditor({ value, channel, onValueChange, onValueCommit }: CurvesEditorProps) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (canvas.current) draw(canvas.current, value, channel)
  }, [value, channel])

  return (
    <CurvesRoot
      aria-label="Curves"
      value={value}
      channel={channel}
      onValueChange={onValueChange}
      onValueCommit={onValueCommit}
      style={{ "--curve": CHANNELS[channel].color || INK } as CSSProperties}
    >
      <CurvesSurface>
        <canvas ref={canvas} width={SIZE} height={SIZE} aria-hidden="true" />
        {value[channel].map(([x, y], index) => (
          <CurvesPoint
            key={`${channel}-${index}`}
            value={String(index)}
            aria-label={`${CHANNELS[channel].label} point ${index + 1}`}
            style={{ "--x": x, "--y": y } as CSSProperties}
          />
        ))}
      </CurvesSurface>
    </CurvesRoot>
  )
}
