import {
  bindDrag,
  createChange,
  createCommit,
  definePrimitive,
  type ChangeDetails,
  type CommitDetails,
} from "@ui-sdk/core"
import { IDENTITY, type Channel, type Curves, type Point } from "@/lib/haze/model"

type CurvesReason = "track-press" | "drag" | "step-key" | "point-remove" | "imperative"

type CurvesOptions = {
  value?: Curves
  defaultValue?: Curves
  channel?: Channel
  onValueChange?: (value: Curves, details: ChangeDetails<CurvesReason>) => void
  onValueCommit?: (value: Curves, details: CommitDetails<CurvesReason>) => void
}

const CHANNELS: Channel[] = ["rgb", "r", "g", "b"]
const HIT = 16
const GAP = 0.01
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
const round = (v: number) => Math.round(v * 1000) / 1000

function tidy(points: Point[]): Point[] {
  const sorted = points
    .filter((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))
    .map(([x, y]): Point => [round(clamp(x)), round(clamp(y))])
    .sort((a, b) => a[0] - b[0])
  return sorted.length >= 2 ? sorted : IDENTITY.map((p) => [...p] as Point)
}

function percent(v: number) {
  return Math.round(v * 100)
}

const curves = definePrimitive({
  name: "curves",
  options: {
    value: "value",
    defaultValue: "value",
    channel: "string",
    onValueChange: "callback",
    onValueCommit: "callback",
  },
  controlled: ["value"],
  commits: ["value"],
  state: (options: CurvesOptions) => ({
    value: options.value ?? options.defaultValue ?? {
      rgb: IDENTITY,
      r: IDENTITY,
      g: IDENTITY,
      b: IDENTITY,
    },
    channel: options.channel ?? ("rgb" as Channel),
  }),
  sync: (options) => ({
    ...(options.value === undefined ? {} : { value: options.value }),
    ...(options.channel === undefined ? {} : { channel: options.channel }),
  }),
  api: (context) => {
    const change = createChange(context)
    const commit = createCommit(context)
    let stop: (() => void) | undefined
    context.onDestroy(() => stop?.())

    const points = () => {
      const { value, channel } = context.store.get()
      return value[channel].map((p) => [...p] as Point)
    }

    const write = (channel: Channel, next: Point[], reason: CurvesReason, event?: Event) => {
      const value = { ...context.store.get().value, [channel]: next }
      return change("value", value, { reason, event }) ? value : null
    }

    const save = (reason: CurvesReason, event?: Event) =>
      commit("value", context.store.get().value, { reason, event })

    const set = (channel: Channel, next: Point[], reason: CurvesReason, event?: Event) => {
      const value = write(channel, next, reason, event)
      if (value) commit("value", value, { reason, event })
      return value !== null
    }

    const move = (pts: Point[], index: number, x: number, y: number) => {
      const lo = index > 0 ? pts[index - 1][0] + GAP : 0
      const hi = index < pts.length - 1 ? pts[index + 1][0] - GAP : 1
      pts[index] = [round(clamp(x, lo, hi)), round(clamp(y))]
    }

    const remove = (index: number, event?: Event) => {
      const pts = points()
      if (index <= 0 || index >= pts.length - 1) return false
      pts.splice(index, 1)
      return set(context.store.get().channel, pts, "point-remove", event)
    }

    return {
      setPoints(channel: Channel, next: Point[]) {
        if (!CHANNELS.includes(channel)) return false
        return set(channel, tidy(next), "imperative")
      },
      reset(channel?: Channel) {
        const target = channel ?? context.store.get().channel
        if (!CHANNELS.includes(target)) return false
        return set(target, IDENTITY.map((p) => [...p] as Point), "imperative")
      },
      pointerdown(event: PointerEvent, el: HTMLElement) {
        if (event.button !== 0) return
        event.preventDefault()
        const { channel } = context.store.get()
        const box = el.getBoundingClientRect()
        const at = (e: { clientX?: number; x?: number; clientY?: number; y?: number }) => [
          ((e.clientX ?? e.x ?? 0) - box.left) / box.width,
          1 - ((e.clientY ?? e.y ?? 0) - box.top) / box.height,
        ]
        const pts = points()
        const [x, y] = at(event)
        let index = pts.findIndex(
          ([px, py]) => Math.hypot((px - x) * box.width, (py - y) * box.height) < HIT,
        )
        let added = false
        if (index < 0) {
          const nx = round(clamp(x, GAP, 1 - GAP))
          pts.push([nx, round(clamp(y))])
          pts.sort((a, b) => a[0] - b[0])
          index = pts.findIndex((p) => p[0] === nx)
          added = true
          write(channel, pts, "track-press", event)
        }
        stop?.()
        stop = bindDrag(el, event, {
          onMove: ({ x: cx, y: cy, event: e }) => {
            if (index < 0) return
            const [mx, my] = at({ x: cx, y: cy })
            const outside = mx < -0.08 || mx > 1.08 || my < -0.08 || my > 1.08
            if (outside && pts.length > 2 && index > 0 && index < pts.length - 1) {
              pts.splice(index, 1)
              index = -1
              write(channel, pts, "point-remove", e)
              return
            }
            move(pts, index, mx, my)
            write(channel, pts, "drag", e)
          },
          onEnd: (e) => {
            stop = undefined
            save(added ? "track-press" : "drag", e)
          },
        })
      },
      dblclick(event: MouseEvent, el: HTMLElement) {
        const box = el.getBoundingClientRect()
        const x = (event.clientX - box.left) / box.width
        const y = 1 - (event.clientY - box.top) / box.height
        const index = points().findIndex(
          ([px, py]) => Math.hypot((px - x) * box.width, (py - y) * box.height) < HIT,
        )
        if (index >= 0) remove(index, event)
      },
      keydown(event: KeyboardEvent, index: number) {
        if (event.key === "Delete" || event.key === "Backspace") {
          event.preventDefault()
          remove(index, event)
          return
        }
        const by = event.shiftKey ? 0.1 : 0.01
        const delta: Record<string, [number, number]> = {
          ArrowLeft: [-by, 0],
          ArrowRight: [by, 0],
          ArrowUp: [0, by],
          ArrowDown: [0, -by],
        }
        const d = delta[event.key]
        if (!d) return
        event.preventDefault()
        const pts = points()
        if (!pts[index]) return
        move(pts, index, pts[index][0] + d[0], pts[index][1] + d[1])
        set(context.store.get().channel, pts, "step-key", event)
      },
    }
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      attrs: (state) => ({ "data-channel": state.channel }),
    }),
    surface: slot({
      on: {
        pointerdown: (event, { el, api }) => {
          if (el && event.target === el) api.pointerdown(event as PointerEvent, el)
        },
        dblclick: (event, { el, api }) => {
          if (el) api.dblclick(event as MouseEvent, el)
        },
      },
    }),
    point: slot<{ value: string }>({
      props: { value: "string" },
      role: "slider",
      focus: "tab-stop",
      keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Delete", "Backspace"],
      attrs: (state, part) => {
        const index = Number(part.key)
        const point = state.value[state.channel][index] ?? [0, 0]
        const last = state.value[state.channel].length - 1
        return {
          tabindex: "0",
          "aria-valuenow": String(percent(point[1])),
          "aria-valuemin": "0",
          "aria-valuemax": "100",
          "aria-valuetext": `In ${percent(point[0])}, out ${percent(point[1])}`,
          "data-end": index === 0 || index === last ? "" : undefined,
        }
      },
      on: {
        keydown: (event, { api, key }) => api.keydown(event as KeyboardEvent, Number(key)),
        pointerdown: (event, { api, el }) => {
          const surface = el?.closest<HTMLElement>("[data-slot=curves-surface]")
          if (surface) api.pointerdown(event as PointerEvent, surface)
        },
      },
    }),
  }),
  agent: { actions: ["setPoints", "reset"] },
})

export { curves, type CurvesOptions, type CurvesReason }
