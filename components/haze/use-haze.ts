"use client"

import { useCallback, useEffect, useReducer, useRef } from "react"
import {
  freshState,
  loadState,
  saveState,
  withLookTracked,
  type Haze,
} from "@/lib/haze/model"

type Store = { state: Haze; past: string[]; index: number; loaded: boolean }

type Action =
  | { type: "set"; state: Haze }
  | { type: "commit"; state?: Haze }
  | { type: "go"; by: number; hasUpload: boolean }
  | { type: "load"; state: Haze }

const LIMIT = 100

function reducer(store: Store, action: Action): Store {
  switch (action.type) {
    case "set":
      return { ...store, state: action.state }
    case "commit": {
      const state = withLookTracked(action.state ?? store.state)
      const json = JSON.stringify(state)
      if (json === store.past[store.index]) return { ...store, state }
      const past = [...store.past.slice(0, store.index + 1), json].slice(-LIMIT)
      return { ...store, state, past, index: past.length - 1 }
    }
    case "go": {
      const index = store.index + action.by
      if (index < 0 || index >= store.past.length) return store
      const state: Haze = JSON.parse(store.past[index])
      if (state.photo === "upload" && !action.hasUpload) state.photo = store.state.photo
      return { ...store, state, index }
    }
    case "load":
      if (store.loaded) return store
      return { state: action.state, past: [JSON.stringify(action.state)], index: 0, loaded: true }
  }
}

function init(): Store {
  const state = freshState()
  return { state, past: [JSON.stringify(state)], index: 0, loaded: false }
}

export function useHaze() {
  const [store, dispatch] = useReducer(reducer, undefined, init)
  const latestRef = useRef(store.state)
  const hasUploadRef = useRef(false)

  useEffect(() => {
    latestRef.current = store.state
  }, [store.state])

  useEffect(() => {
    dispatch({ type: "load", state: loadState() })
  }, [])

  useEffect(() => {
    if (store.loaded) saveState(JSON.parse(store.past[store.index]))
  }, [store.loaded, store.past, store.index])

  const set = useCallback((patch: Partial<Haze>) => {
    latestRef.current = { ...latestRef.current, ...patch }
    dispatch({ type: "set", state: latestRef.current })
  }, [])

  const commit = useCallback((patch?: Partial<Haze>) => {
    if (patch) latestRef.current = { ...latestRef.current, ...patch }
    dispatch({ type: "commit", state: latestRef.current })
  }, [])

  const replace = useCallback((state: Haze) => {
    latestRef.current = state
    dispatch({ type: "commit", state })
  }, [])

  const go = useCallback((by: number) => {
    dispatch({ type: "go", by, hasUpload: hasUploadRef.current })
  }, [])

  return {
    state: store.state,
    latestRef,
    hasUploadRef,
    canUndo: store.index > 0,
    canRedo: store.index < store.past.length - 1,
    set,
    commit,
    replace,
    undo: useCallback(() => go(-1), [go]),
    redo: useCallback(() => go(1), [go]),
  }
}

export type HazeStore = ReturnType<typeof useHaze>
