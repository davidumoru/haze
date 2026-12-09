import { expect, test } from "vitest"
import {
  BASE,
  IDENTITY,
  PRESETS,
  applyLook,
  curvesLut,
  goCrazy,
  isEdited,
  spline,
} from "@/lib/haze/model"

test("a straight curve maps every level to itself", () => {
  const f = spline(IDENTITY)
  for (const x of [0, 0.25, 0.5, 1]) expect(f(x)).toBeCloseTo(x, 6)
  const lut = curvesLut(BASE.curves)
  expect([lut[0], lut[128 * 4], lut[255 * 4 + 2]]).toEqual([0, 128, 255])
})

test("a curve passes through its points and stays in range", () => {
  const f = spline([[0, 0.6], [0.5, 0.95], [0.72, 0.98], [0.9, 0.5], [1, 0.45]])
  expect(f(0.5)).toBeCloseTo(0.95, 6)
  for (let x = 0; x <= 1; x += 0.01) {
    expect(f(x)).toBeGreaterThanOrEqual(0)
    expect(f(x)).toBeLessThanOrEqual(1)
  }
})

test("a look only changes effects and stays picked while edited", () => {
  const before = { ...BASE, aspect: "9:16" as const, photo: "torp", zoom: 2, ox: 0.1, hue: 90 }
  const look = applyLook(before, "Dogwood")
  expect(look).toMatchObject({ aspect: "9:16", photo: "torp", zoom: 2, ox: 0.1 })
  expect(look.hue).toBe(PRESETS.Dogwood.hue)
  expect(isEdited(look)).toBe(false)
  expect(isEdited({ ...look, zoom: 3, photo: "cosmos" })).toBe(false)
  const edited = { ...look, grain: 80 }
  expect(isEdited(edited)).toBe(true)
  expect(edited.look).toBe("Dogwood")
  expect(isEdited(applyLook(edited, edited.look))).toBe(false)
  expect(isEdited(BASE)).toBe(false)
})

test("going crazy only touches colour", () => {
  const crazy = goCrazy(BASE)
  expect(crazy.photo).toBe(BASE.photo)
  expect(crazy.gauss).toBe(BASE.gauss)
  expect(crazy.fillOp).toBeGreaterThanOrEqual(25)
  expect(crazy.fill).toMatch(/^#[0-9a-f]{6}$/)
})
