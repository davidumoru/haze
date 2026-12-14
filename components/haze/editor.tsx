"use client"

import { Button } from "@ui-sdk/react/button"
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
} from "@ui-sdk/react/color-picker"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { FileInput, FileInputTrigger } from "@ui-sdk/react/file-input"
import { Popover, PopoverContent, PopoverTrigger } from "@ui-sdk/react/popover"
import { Radio, RadioGroup } from "@ui-sdk/react/radio"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import { useShortcut, useShortcutHint } from "@ui-sdk/react/shortcuts"
import { Switch, SwitchThumb } from "@ui-sdk/react/switch"
import { Toast, ToastRegion, ToastTitle, toast } from "@ui-sdk/react/toast"
import { Toolbar, ToolbarButton } from "@ui-sdk/react/toolbar"
import {
  Tooltip,
  TooltipContent,
  TooltipShortcut,
  TooltipTrigger,
} from "@ui-sdk/react/tooltip"
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import {
  ASPECTS,
  BASE,
  CHANNELS,
  IDENTITY,
  MODES,
  PRESETS,
  SAMPLES,
  TEXTURES,
  TEXTURE_MODES,
  applyLook,
  goCrazy,
  isEdited,
  shuffleCurve,
  type Aspect,
  type Channel,
  type Haze,
} from "@/lib/haze/model"
import { connectAgent } from "@/lib/agent"
import type { Renderer } from "@/lib/haze/renderer"
import { CurvesEditor } from "./curves-editor"
import { CrazyIcon, LogoIcon, PlusIcon, RedoIcon, UndoIcon } from "./icons"
import { Knob } from "./knob"
import { Stage } from "./stage"
import { useHaze } from "./use-haze"

type NumberKey = {
  [K in keyof Haze]: Haze[K] extends number ? K : never
}[keyof Haze]

type Range = {
  key: NumberKey
  label: string
  min: number
  max: number
  step: number
  format?: (v: number) => string
}

const degrees = (v: number) => `${v}°`
const percent = (v: number) => `${v}%`
const fixed = (digits: number, suffix = "") => (v: number) => `${v.toFixed(digits)}${suffix}`

const RANGES = {
  hue: { key: "hue", label: "Hue", min: -180, max: 180, step: 1, format: degrees },
  sat: { key: "sat", label: "Saturation", min: -100, max: 100, step: 1 },
  lit: { key: "lit", label: "Lightness", min: -100, max: 100, step: 1 },
  fillOp: { key: "fillOp", label: "Layer opacity", min: 0, max: 100, step: 1, format: percent },
  gauss: { key: "gauss", label: "Gaussian blur", min: 0, max: 6, step: 0.05, format: fixed(2) },
  motion: { key: "motion", label: "Motion blur", min: 0, max: 15, step: 0.1, format: fixed(1) },
  mAng: { key: "mAng", label: "Blur angle", min: 0, max: 180, step: 1, format: degrees },
  grain: { key: "grain", label: "Grain amount", min: 0, max: 50, step: 0.5 },
  gSize: { key: "gSize", label: "Grain size", min: 1, max: 4, step: 0.1, format: fixed(1) },
  texOp: { key: "texOp", label: "Texture strength", min: 0, max: 100, step: 1, format: percent },
  texScale: { key: "texScale", label: "Texture scale", min: 0.5, max: 3, step: 0.05, format: fixed(2, "×") },
  fade: { key: "fade", label: "Fade", min: 0, max: 60, step: 1, format: percent },
  zoom: { key: "zoom", label: "Zoom", min: 1, max: 5, step: 0.01, format: fixed(2, "×") },
  rot: { key: "rot", label: "Rotate", min: -180, max: 180, step: 1, format: degrees },
} satisfies Record<string, Range>

const EXPORT_WIDTHS = ["1080", "2160", "3240"]

function Card({ title, tip, actions, children }: { title: string; tip?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section data-name="card" aria-label={title}>
      <div data-name="card-head">
        <h2>{title}</h2>
        {actions}
      </div>
      {tip && <p data-name="tip">{tip}</p>}
      {children}
    </section>
  )
}

function Segments<T extends string>({
  label,
  name,
  value,
  items,
  onChange,
}: {
  label: string
  name?: string
  value: T | null
  items: [T, string][]
  onChange: (value: T) => void
}) {
  return (
    <SegmentedControl
      aria-label={label}
      data-count={items.length}
      data-name={name}
      value={value}
      onValueChange={(next) => next !== null && onChange(next as T)}
    >
      <SegmentedControlIndicator />
      {items.map(([v, text]) => (
        <SegmentedControlItem key={v} value={v}>
          {text}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}

function Picker({
  label,
  value,
  items,
  onChange,
}: {
  label: string
  value: string
  items: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  return (
    <Field data-name="picker">
      <FieldLabel>{label}</FieldLabel>
      <Select items={items} value={value} onValueChange={(next) => next !== null && onChange(String(next))}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
              <SelectItemIndicator />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

function KeyButton({
  label,
  shortcut,
  className,
  disabled,
  onPress,
  children,
}: {
  label: string
  shortcut: string
  className?: string
  disabled?: boolean
  onPress: () => void
  children: ReactNode
}) {
  return (
    <Tooltip shortcut={shortcut}>
      <TooltipTrigger
        render={<ToolbarButton />}
        aria-label={label}
        data-name="key"
        className={className}
        disabled={disabled}
        onClick={onPress}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent sideOffset={14}>
        {label}
        <TooltipShortcut />
      </TooltipContent>
    </Tooltip>
  )
}

function download(blob: Blob, name: string) {
  const a = document.createElement("a")
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}

export function Editor() {
  const haze = useHaze()
  const { state, set, commit, replace, undo, redo, canUndo, canRedo, latestRef, hasUploadRef } = haze
  const rendererRef = useRef<Renderer | null>(null)
  const [channel, setChannel] = useState<Channel>("rgb")
  const [upload, setUpload] = useState<string | null>(null)
  const [exportWidth, setExportWidth] = useState("2160")

  useEffect(() => connectAgent(), [])

  useEffect(() => () => {
    if (upload) URL.revokeObjectURL(upload)
  }, [upload])

  const photoSrc =
    state.photo === "upload" ? upload : (SAMPLES.find((s) => s.id === state.photo)?.src ?? null)

  const onPhotoError = useCallback(() => {
    toast("Couldn’t read that image")
  }, [])

  const crazy = () => replace(goCrazy(latestRef.current))

  const exportPng = async () => {
    const gl = rendererRef.current
    if (!gl?.ready) return
    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)))
    const s = latestRef.current
    try {
      const { blob, width } = await gl.exportPng(s, Number(exportWidth), ASPECTS[s.aspect])
      const name = `haze-${s.aspect.replace(":", "x")}-${width}.png`
      download(blob, name)
      toast(`Exported ${name}`)
    } catch {
      toast("Couldn’t export the image")
    }
  }

  useShortcut("mod+z", undo, { description: "Undo", allowInInput: false })
  useShortcut("mod+shift+z", redo, { description: "Redo", allowInInput: false })
  useShortcut("g", crazy, { description: "Go crazy" })
  useShortcut("e", () => void exportPng(), { description: "Export" })
  const exportHint = useShortcutHint("e")

  const takeFile = (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast("That file isn’t an image")
      return
    }
    hasUploadRef.current = true
    setUpload(URL.createObjectURL(file))
    commit({ photo: "upload", ox: 0, oy: 0, zoom: 1 })
  }

  const knob = (range: Range) => (
    <Knob
      key={range.key}
      label={range.label}
      value={state[range.key]}
      min={range.min}
      max={range.max}
      step={range.step}
      reset={BASE[range.key]}
      format={range.format}
      onLive={(v) => set({ [range.key]: v })}
      onCommit={(v) => commit(v === undefined ? undefined : { [range.key]: v })}
    />
  )

  const photos = [
    ...SAMPLES.map((s) => ({ value: s.id, label: s.name, src: s.src })),
    ...(upload ? [{ value: "upload", label: "Your photo", src: upload }] : []),
  ]

  return (
    <FileInput accept="image/*" onValueChange={(files) => takeFile(files[0])} data-name="app">
      <header data-name="header">
        <h1>
          <span data-name="logo">
            <LogoIcon />
          </span>
          <span className="sr-only">haze</span>
        </h1>
        <Toolbar aria-label="Actions" data-name="tray">
          <KeyButton label="Undo" shortcut="mod+z" className="c-pink" disabled={!canUndo} onPress={undo}>
            <UndoIcon />
          </KeyButton>
          <KeyButton label="Redo" shortcut="mod+shift+z" className="c-lemon" disabled={!canRedo} onPress={redo}>
            <RedoIcon />
          </KeyButton>
          <KeyButton label="Go crazy" shortcut="g" className="c-lime" onPress={crazy}>
            <CrazyIcon />
          </KeyButton>
          <Tooltip shortcut="e">
            <TooltipTrigger
              render={<ToolbarButton render={<Button pendingAnnouncement="Exporting" onClick={exportPng} />} />}
              data-name="export"
              aria-keyshortcuts={exportHint.ariaKeyshortcuts}
            >
              Export
            </TooltipTrigger>
            <TooltipContent sideOffset={14}>
              {`${exportWidth} px PNG`}
              <TooltipShortcut />
            </TooltipContent>
          </Tooltip>
        </Toolbar>
      </header>
      <main data-name="main">
        <Stage haze={haze} photoSrc={photoSrc} rendererRef={rendererRef} onPhotoError={onPhotoError} />
        <aside data-name="panel">
          <Card
            title="Looks"
            actions={
              isEdited(state) && (
                <Button
                  data-name="chip"
                  className="c-pink"
                  onClick={() => replace(applyLook(latestRef.current, latestRef.current.look))}
                >
                  Revert
                </Button>
              )
            }
          >
            <Segments
              label="Look"
              name="looks"
              value={state.look || null}
              items={Object.keys(PRESETS).map((k) => [k, k])}
              onChange={(look) => replace(applyLook(latestRef.current, look))}
            />
          </Card>

          <Card title="Photo">
            <div data-name="thumbs">
              <RadioGroup
                aria-label="Photo"
                value={state.photo}
                onValueChange={(photo) => photo && commit({ photo: String(photo), ox: 0, oy: 0 })}
              >
                {photos.map((p) => (
                  <label key={p.value} data-name="thumb" style={{ backgroundImage: `url(${p.src})` }}>
                    <Radio value={p.value} />
                    <span>{p.label}</span>
                  </label>
                ))}
              </RadioGroup>
              <FileInputTrigger data-name="upload" aria-label="Upload image">
                <PlusIcon />
              </FileInputTrigger>
            </div>
            <p data-name="credit">
              Samples from Wikimedia Commons: dogwood by David J. Stang (
              <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">
                CC BY-SA 4.0
              </a>
              ), the rest public domain (CC0).
            </p>
          </Card>

          <Card
            title="Curves"
            tip="Click to add a point, drag one out to remove it."
            actions={
              <div data-name="card-actions">
                <Button data-name="chip" className="c-lemon" onClick={() => commit({ curves: { ...state.curves, [channel]: shuffleCurve(channel) } })}>
                  Shuffle curve
                </Button>
                <Button data-name="chip" className="c-pink" onClick={() => commit({ curves: { ...state.curves, [channel]: IDENTITY } })}>
                  Reset curve
                </Button>
              </div>
            }
          >
            <Segments
              label="Curve channel"
              value={channel}
              items={(Object.keys(CHANNELS) as Channel[]).map((k) => [k, CHANNELS[k].label])}
              onChange={setChannel}
            />
            <CurvesEditor
              value={state.curves}
              channel={channel}
              onValueChange={(curves) => set({ curves })}
              onValueCommit={() => commit()}
            />
          </Card>

          <Card title="Hue & saturation">
            {knob(RANGES.hue)}
            {knob(RANGES.sat)}
            {knob(RANGES.lit)}
          </Card>

          <Card title="Colour layer">
            <Field data-name="picker">
              <FieldLabel>Layer colour</FieldLabel>
              <ColorPicker
                aria-label="Layer colour"
                format="hex"
                value={state.fill}
                onValueChange={(fill) => set({ fill })}
                onValueCommit={() => commit()}
              >
                <Popover>
                  <PopoverTrigger data-name="swatch-trigger" aria-label="Colour picker">
                    <ColorPickerSwatch />
                    <span>{state.fill}</span>
                  </PopoverTrigger>
                  <PopoverContent data-name="color-popover" sideOffset={8}>
                    <ColorPickerArea>
                      <ColorPickerAreaThumb />
                    </ColorPickerArea>
                    <ColorPickerSlider channel="hue">
                      <ColorPickerSliderThumb />
                    </ColorPickerSlider>
                    <ColorPickerInput aria-label="Hex" />
                  </PopoverContent>
                </Popover>
              </ColorPicker>
            </Field>
            <Picker
              label="Layer blend"
              value={String(state.fillMode)}
              items={MODES.map((m, i) => ({ value: String(i), label: m }))}
              onChange={(v) => commit({ fillMode: Number(v) })}
            />
            {knob(RANGES.fillOp)}
          </Card>

          <Card title="Blur">
            {knob(RANGES.gauss)}
            {knob(RANGES.motion)}
            {knob(RANGES.mAng)}
          </Card>

          <Card title="Grain">
            {knob(RANGES.grain)}
            {knob(RANGES.gSize)}
            <label data-name="switch-row">
              <Switch
                checked={state.mono}
                onCheckedChange={(mono) => commit({ mono })}
              >
                <SwitchThumb />
              </Switch>
              Monochrome grain
            </label>
          </Card>

          <Card title="Texture">
            <Segments
              label="Print texture"
              value={String(state.tex)}
              items={TEXTURES.map((t, i) => [String(i), t])}
              onChange={(v) => commit({ tex: Number(v) })}
            />
            <Picker
              label="Texture blend"
              value={String(state.texMode)}
              items={TEXTURE_MODES.map((m, i) => ({ value: String(i), label: MODES[m] }))}
              onChange={(v) => commit({ texMode: Number(v) })}
            />
            {knob(RANGES.texOp)}
            {knob(RANGES.texScale)}
            {knob(RANGES.fade)}
          </Card>

          <Card title="Frame">
            <Segments<Aspect>
              label="Aspect ratio"
              value={state.aspect}
              items={(Object.keys(ASPECTS) as Aspect[]).map((k) => [k, k])}
              onChange={(aspect) => commit({ aspect })}
            />
            {knob(RANGES.zoom)}
            {knob(RANGES.rot)}
            <Picker
              label="PNG width"
              value={exportWidth}
              items={EXPORT_WIDTHS.map((w) => ({ value: w, label: `${w} px` }))}
              onChange={setExportWidth}
            />
          </Card>
        </aside>
      </main>
      <ToastRegion data-name="toasts">
        {() => (
          <Toast>
            <ToastTitle />
          </Toast>
        )}
      </ToastRegion>
    </FileInput>
  )
}

