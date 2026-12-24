"use client"

import { useCallback, useSyncExternalStore } from "react"

type Listener = () => void

const listenersByKey = new Map<string, Set<Listener>>()
const cacheByKey = new Map<string, { raw: string | null; value: unknown }>()

function subscribeToKey(key: string, listener: Listener): () => void {
  let set = listenersByKey.get(key)
  if (!set) {
    set = new Set()
    listenersByKey.set(key, set)
  }
  set.add(listener)

  return () => {
    set?.delete(listener)
    if (set && set.size === 0) {
      listenersByKey.delete(key)
    }
  }
}

function notifyKey(key: string) {
  const set = listenersByKey.get(key)
  if (!set) return
  for (const listener of set) {
    listener()
  }
}

function readSnapshot<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key)
    const cached = cacheByKey.get(key)
    if (cached && cached.raw === raw) {
      return cached.value as T | null
    }
    const parsed = raw ? (JSON.parse(raw) as T) : null
    cacheByKey.set(key, { raw, value: parsed })
    return parsed
  } catch {
    return null
  }
}

export function useSessionDraft<T>(key: string) {
  const subscribe = useCallback(
    (listener: Listener) => subscribeToKey(key, listener),
    [key]
  )
  const getSnapshot = useCallback(() => readSnapshot<T>(key), [key])
  const getServerSnapshot = useCallback(() => null as T | null, [])

  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const setValue = useCallback(
    (next: T | null | ((prev: T | null) => T | null)) => {
      const current = readSnapshot<T>(key)
      const resolved =
        typeof next === "function"
          ? (next as (prev: T | null) => T | null)(current)
          : next

      try {
        if (resolved === null) {
          sessionStorage.removeItem(key)
          cacheByKey.set(key, { raw: null, value: null })
        } else {
          const raw = JSON.stringify(resolved)
          sessionStorage.setItem(key, raw)
          cacheByKey.set(key, { raw, value: resolved })
        }
      } catch {
        // Ignore quota or storage restriction errors.
      }

      notifyKey(key)
    },
    [key]
  )

  return [value, setValue] as const
}
