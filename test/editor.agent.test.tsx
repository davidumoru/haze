import { act, render, screen } from "@testing-library/react"
import { createAgent } from "@ui-sdk/react/agent"
import { beforeEach, expect, test } from "vitest"
import { Editor } from "@/components/haze/editor"

const agent = createAgent()

const saved = () => JSON.parse(localStorage.getItem("haze.v1") ?? "null")

const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)))

beforeEach(() => localStorage.clear())

const CONTROLS = [
  "Actions",
  "Export",
  "Hold to compare",
  "Look",
  "Photo",
  "Upload image",
  "Shuffle curve",
  "Reset curve",
  "Curve channel",
  "Curves",
  "Hue",
  "Saturation",
  "Lightness",
  "Colour picker",
  "Layer colour",
  "Layer blend",
  "Layer opacity",
  "Gaussian blur",
  "Motion blur",
  "Blur angle",
  "Grain amount",
  "Grain size",
  "Monochrome grain",
  "Print texture",
  "Texture blend",
  "Texture strength",
  "Texture scale",
  "Fade",
  "Aspect ratio",
  "Zoom",
  "Rotate",
  "PNG width",
]

test("an agent can find every control by name", async () => {
  render(<Editor />)
  await settle()

  const components = agent
    .snapshot()
    .filter((entry) => !entry.offPage && entry.component !== "more")
  for (const entry of components) {
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy()
  }
  const labels = components.map((entry) => entry.label)
  for (const label of CONTROLS) {
    expect(labels, `${label} is missing from the snapshot`).toContain(label)
  }
  expect(new Set(labels).size).toBe(labels.length)
})

test("an agent can build a look", async () => {
  render(<Editor />)
  await settle()

  const result = await agent.act({
    steps: [
      { ref: "Look", action: "setValue", args: ["Sherbet"] },
      { ref: "Hue", action: "setValue", args: [40] },
      { ref: "Layer blend", action: "setValue", args: ["Screen"] },
      { ref: "Layer colour", action: "setValue", args: ["#00aaff"] },
      { ref: "Monochrome grain", action: "setChecked", args: [false] },
      { ref: "Print texture", action: "setValue", args: ["Grunge"] },
      { ref: "Aspect ratio", action: "setValue", args: ["9:16"] },
      {
        ref: "Curves",
        action: "setPoints",
        args: ["r", [[0, 0.2], [0.5, 0.7], [1, 1]]],
      },
    ],
  })
  expect(result.ok, result.error?.message).toBe(true)
  await settle()

  const state = saved()
  expect(state.photo).toBe("dogwood")
  expect(state.hue).toBe(40)
  expect(state.fillMode).toBe(2)
  expect(state.fill).toBe("#00aaff")
  expect(state.mono).toBe(false)
  expect(state.tex).toBe(3)
  expect(state.aspect).toBe("9:16")
  expect(state.curves.r).toEqual([[0, 0.2], [0.5, 0.7], [1, 1]])
  expect(state.look).toBe("Sherbet")
  expect(screen.getByRole("button", { name: "Revert" })).toBeTruthy()
  expect(screen.getByRole("slider", { name: "Hue" })).toHaveProperty("value", "40")
  expect(screen.getByRole("combobox", { name: "Layer blend" }).textContent).toBe("Screen")
  expect(screen.getByRole("switch", { name: "Monochrome grain" }).getAttribute("aria-checked")).toBe("false")
})

test("each agent change is saved to history on its own", async () => {
  render(<Editor />)
  await settle()

  const steps = [
    { step: { ref: "Hue", action: "setValue", args: [40] }, check: () => saved().hue === 40 },
    { step: { ref: "Grain size", action: "setValue", args: [2.5] }, check: () => saved().gSize === 2.5 },
    { step: { ref: "Monochrome grain", action: "setChecked", args: [false] }, check: () => saved().mono === false },
    { step: { ref: "Texture blend", action: "setValue", args: ["Multiply"] }, check: () => saved().texMode === 2 },
    { step: { ref: "Layer colour", action: "setValue", args: ["#123456"] }, check: () => saved().fill === "#123456" },
  ]
  for (const { step, check } of steps) {
    const result = await agent.act({ steps: [step] })
    expect(result.ok, result.error?.message).toBe(true)
    await settle()
    expect(check(), `${step.ref} wasn't saved`).toBe(true)
  }
})

test("an agent can undo and go crazy from the toolbar", async () => {
  render(<Editor />)
  await settle()

  const undo = screen.getByRole("button", { name: "Undo" })
  expect(undo.getAttribute("aria-disabled")).toBe("true")

  let result = await agent.act({
    steps: [{ ref: "Actions", action: "press", args: ["Go crazy"] }],
  })
  expect(result.ok, result.error?.message).toBe(true)
  await settle()
  expect(screen.getByRole("button", { name: "Revert" })).toBeTruthy()
  expect(undo.getAttribute("aria-disabled")).toBeNull()

  result = await agent.act({ steps: [{ ref: "Actions", action: "press", args: ["Undo"] }] })
  expect(result.ok, result.error?.message).toBe(true)
  await settle()
  expect(screen.queryByRole("button", { name: "Revert" })).toBeNull()
})

test("revert appears only after an edit and restores the look, not the photo", async () => {
  render(<Editor />)
  await settle()
  expect(screen.queryByRole("button", { name: "Revert" })).toBeNull()

  let result = await agent.act({
    steps: [
      { ref: "Photo", action: "setValue", args: ["Cosmos"] },
      { ref: "Hue", action: "setValue", args: [90] },
    ],
  })
  expect(result.ok, result.error?.message).toBe(true)
  await settle()
  expect(saved()).toMatchObject({ photo: "cosmos", look: "Dogwood", hue: 90 })

  result = await agent.act({ steps: [{ ref: "Revert", action: "press" }] })
  expect(result.ok, result.error?.message).toBe(true)
  await settle()
  expect(saved()).toMatchObject({ photo: "cosmos", look: "Dogwood", hue: -20 })
  expect(screen.queryByRole("button", { name: "Revert" })).toBeNull()
})

test("an agent can reset a curve and pick a photo", async () => {
  render(<Editor />)
  await settle()

  const result = await agent.act({
    steps: [
      { ref: "Curves", action: "reset", args: ["rgb"] },
      { ref: "Photo", action: "setValue", args: ["Cosmos"] },
    ],
  })
  expect(result.ok, result.error?.message).toBe(true)
  await settle()
  expect(saved().curves.rgb).toEqual([[0, 0], [1, 1]])
  expect(saved().photo).toBe("cosmos")
})
