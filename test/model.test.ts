import { expect, test } from "vitest"
import {
  BASE,
  IDENTITY,
  PRESETS,
  applyLook,
  curvesLut,
  goCrazy,
  resetEffects,
  spline,
  withLookTracked,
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

test("a look only changes effects and is dropped once an effect changes", () => {
  const before = { ...BASE, aspect: "9:16" as const, photo: "torp", zoom: 2, ox: 0.1, hue: 90 }
  const look = applyLook(before, "Sky dye")
  expect(look).toMatchObject({ aspect: "9:16", photo: "torp", zoom: 2, ox: 0.1, hue: 0 })
  expect(look.motion).toBe(PRESETS["Sky dye"].motion)
  expect(withLookTracked({ ...look, zoom: 3, photo: "cosmos" }).look).toBe("Sky dye")
  expect(withLookTracked({ ...look, hue: 12 }).look).toBe("")
})

test("resetting effects keeps the photo and framing", () => {
  const state = applyLook({ ...BASE, photo: "torp", zoom: 2, rot: 15 }, "Sherbet")
  const reset = resetEffects(state)
  expect(reset).toMatchObject({ photo: "torp", zoom: 2, rot: 15, look: "" })
  expect(reset.curves).toEqual(BASE.curves)
  expect(reset.grain).toBe(0)
})

test("going crazy only touches colour", () => {
  const crazy = goCrazy(BASE)
  expect(crazy.photo).toBe(BASE.photo)
  expect(crazy.gauss).toBe(BASE.gauss)
  expect(crazy.fillOp).toBeGreaterThanOrEqual(25)
  expect(crazy.fill).toMatch(/^#[0-9a-f]{6}$/)
})
