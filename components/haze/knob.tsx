"use client"

import { Field, FieldLabel } from "@ui-sdk/react/field"
import {
  Slider,
  SliderControl,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@ui-sdk/react/slider"
import type { CSSProperties } from "react"

type KnobProps = {
  label: string
  value: number
  min: number
  max: number
  step: number
  reset: number
  format?: (value: number) => string
  onLive: (value: number) => void
  onCommit: (value?: number) => void
}

export function Knob({ label, value, min, max, step, reset, format, onLive, onCommit }: KnobProps) {
  const span = max - min
  const zero = Math.min(1, Math.max(0, -min / span))
  const at = (value - min) / span
  const fill = {
    "--from": `${Math.min(zero, at) * 100}%`,
    "--to": `${Math.max(zero, at) * 100}%`,
  } as CSSProperties

  return (
    <Field data-name="knob" data-changed={value !== reset ? "" : undefined}>
      <Slider
        value={value}
        min={min}
        max={max}
        step={step}
        format={format}
        onValueChange={(next, details) =>
          details.source === "agent" || details.reason === "imperative"
            ? onCommit(next)
            : onLive(next)
        }
        onValueCommit={() => onCommit()}
      >
        <FieldLabel onDoubleClick={() => onCommit(reset)}>
          {label}
        </FieldLabel>
        <SliderControl title="Double-click to reset" onDoubleClick={() => onCommit(reset)}>
          <SliderTrack style={fill}>
            <SliderThumb />
          </SliderTrack>
        </SliderControl>
        <SliderValue />
      </Slider>
    </Field>
  )
}
