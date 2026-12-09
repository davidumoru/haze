import { checkServer, mount } from "@ui-sdk/core/testing"
import { describe, expect, test, vi } from "vitest"
import { curves } from "@/components/curves/curves"
import type { Curves } from "@/lib/haze/model"

const line: Curves["rgb"] = [
  [0, 0],
  [1, 1],
]

function value(rgb: Curves["rgb"]): Curves {
  return { rgb, r: line, g: line, b: line }
}

const markup = (count: number) =>
  `<root aria-label="Curves"><surface>${Array.from(
    { length: count },
    (_, i) => `<point value="${i}" aria-label="Point ${i + 1}"></point>`,
  ).join("")}</surface></root>`

describe("curves keys", () => {
  test("arrows move the focused point and report step-key", async () => {
    const view = mount(curves, { defaultValue: value([[0, 0], [0.5, 0.5], [1, 1]]) }, markup(3))
    try {
      view.part("point", "1")!.focus()
      await view.keys("ArrowUp", "ArrowRight")
      expect(view.state.value.rgb[1]).toEqual([0.51, 0.51])
      expect(view.changes.at(-1)).toMatchObject({ key: "value", reason: "step-key" })

      await view.keys("Shift+ArrowDown", "ArrowLeft", "ArrowLeft")
      expect(view.state.value.rgb[1]).toEqual([0.49, 0.41])
    } finally {
      view.unmount()
    }
  })

  test("a point stays between its neighbours and inside the box", async () => {
    const view = mount(curves, { defaultValue: value([[0, 0], [0.5, 0.95], [0.6, 1]]) }, markup(3))
    try {
      view.part("point", "1")!.focus()
      await view.keys("Shift+ArrowRight", "Shift+ArrowUp")
      expect(view.state.value.rgb[1]).toEqual([0.59, 1])
      view.part("point", "2")!.focus()
      await view.keys("Shift+ArrowLeft")
      expect(view.state.value.rgb[2][0]).toBe(0.6)
      view.part("point", "1")!.focus()
      await view.keys("Shift+ArrowLeft", "Shift+ArrowLeft", "Shift+ArrowLeft", "Shift+ArrowLeft", "Shift+ArrowLeft", "Shift+ArrowLeft")
      expect(view.state.value.rgb[1][0]).toBe(0.01)
      view.part("point", "0")!.focus()
      await view.keys("ArrowLeft", "ArrowDown")
      expect(view.state.value.rgb[0]).toEqual([0, 0])
    } finally {
      view.unmount()
    }
  })

  test("Delete removes a middle point but never an end", async () => {
    const view = mount(curves, { defaultValue: value([[0, 0], [0.5, 0.5], [1, 1]]) }, markup(3))
    try {
      view.part("point", "0")!.focus()
      await view.keys("Delete")
      expect(view.state.value.rgb).toHaveLength(3)
      view.part("point", "1")!.focus()
      await view.keys("Backspace")
      expect(view.state.value.rgb).toEqual(line)
      expect(view.changes.at(-1)).toMatchObject({ reason: "point-remove" })
    } finally {
      view.unmount()
    }
  })

  test("points are sliders that read in and out", () => {
    const view = mount(curves, { defaultValue: value([[0, 0], [0.25, 0.75], [1, 1]]) }, markup(3))
    try {
      const point = view.part("point", "1")!
      expect(point.getAttribute("role")).toBe("slider")
      expect(point.getAttribute("tabindex")).toBe("0")
      expect(point.getAttribute("aria-valuenow")).toBe("75")
      expect(point.getAttribute("aria-valuetext")).toBe("In 25, out 75")
      expect(view.part("point", "0")!.hasAttribute("data-end")).toBe(true)
      expect(point.hasAttribute("data-end")).toBe(false)
      expect(view.root.getAttribute("role")).toBe("group")
    } finally {
      view.unmount()
    }
  })
})

describe("curves surface", () => {
  test("pressing the surface adds a point, dragging moves it, release commits once", async () => {
    const onValueCommit = vi.fn()
    const view = mount(curves, { defaultValue: value(line), onValueCommit }, markup(2))
    try {
      const surface = view.part("surface")!
      surface.getBoundingClientRect = () =>
        ({ left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100, x: 0, y: 0 }) as DOMRect
      await view.drag(surface, { by: { x: 0, y: -20 } })
      await view.settle()
      const rgb = view.state.value.rgb
      expect(rgb).toHaveLength(3)
      expect(rgb[1][0]).toBeCloseTo(0.5, 2)
      expect(rgb[1][1]).toBeCloseTo(0.7, 2)
      expect(onValueCommit).toHaveBeenCalledTimes(1)
    } finally {
      view.unmount()
    }
  })
})

describe("curves agent actions", () => {
  test("setPoints tidies the points and reset goes back to a straight line", () => {
    const view = mount(curves, { defaultValue: value(line), channel: "rgb" }, markup(2))
    try {
      expect(view.api.setPoints("g", [[1.4, 0.5], [0.5, -1], [0, 0]])).toBe(true)
      expect(view.state.value.g).toEqual([[0, 0], [0.5, 0], [1, 0.5]])
      expect(view.api.setPoints("x" as "r", line)).toBe(false)
      expect(view.api.reset("g")).toBe(true)
      expect(view.state.value.g).toEqual(line)
      expect(view.changes.at(-1)).toMatchObject({ reason: "imperative" })
    } finally {
      view.unmount()
    }
  })
})

test("renders on the server", () => {
  const html = checkServer(curves, { defaultValue: value([[0, 0], [0.5, 0.5], [1, 1]]) }, markup(3))
  expect(html).toContain('role="slider"')
})
