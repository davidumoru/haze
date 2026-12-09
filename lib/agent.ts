"use client"

import { createAgent, registerTools } from "@ui-sdk/react/agent"

let agent: ReturnType<typeof createAgent> | undefined

export function connectAgent() {
  agent ??= createAgent()
  return registerTools(agent, { allow: (step) => !step.confirm })
}
