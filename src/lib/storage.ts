import { useCallback, useEffect, useState } from 'react'

// All learner state lives in localStorage under the "qc:" prefix — no backend, no login.
const PREFIX = 'qc:'
const listeners = new Map<string, Set<(v: unknown) => void>>()

export function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function writeStore<T>(key: string, value: T) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* storage full or disabled — keep working in memory */
  }
  listeners.get(key)?.forEach((fn) => fn(value))
}

/** useState that persists to localStorage and stays in sync across components and tabs. */
export function useStored<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => readStore(key, fallback))
  useEffect(() => {
    const fn = (v: unknown) => setValue(v as T)
    if (!listeners.has(key)) listeners.set(key, new Set())
    listeners.get(key)!.add(fn)
    const onStorage = (e: StorageEvent) => {
      if (e.key === PREFIX + key) setValue(readStore(key, fallback))
    }
    window.addEventListener('storage', onStorage)
    return () => {
      listeners.get(key)!.delete(fn)
      window.removeEventListener('storage', onStorage)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const v = typeof next === 'function' ? (next as (p: T) => T)(readStore(key, fallback)) : next
      writeStore(key, v)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  )
  return [value, set] as const
}
