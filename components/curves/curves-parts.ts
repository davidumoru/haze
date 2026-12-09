"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { curves } from "./curves"

const {
  Root: CurvesRoot,
  Surface: CurvesSurface,
  Point: CurvesPoint,
} = createParts(curves, {
  root: "div",
  surface: "div",
  point: "div",
})

export { CurvesPoint, CurvesRoot, CurvesSurface }
