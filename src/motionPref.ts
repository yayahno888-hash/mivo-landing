import { useEffect, useSyncExternalStore } from 'react'

const KEY = 'mivo-motion'
const QUERY = '(prefers-reduced-motion: reduce)'
const listeners = new Set<() => void>()
const subscribe = (f: () => void) => {
  const q = matchMedia(QUERY)
  q.addEventListener('change', f)
  listeners.add(f)
  return () => {
    q.removeEventListener('change', f)
    listeners.delete(f)
  }
}

/** System preference wins unless the visitor explicitly turned motion on. index.html sets the same state before first paint. */
export function useMotionPref() {
  const reduced = useSyncExternalStore(subscribe, () => matchMedia(QUERY).matches, () => false)
  const forced = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY) === 'on', () => false)
  const animate = !reduced || forced
  useEffect(() => {
    document.documentElement.dataset.motion = animate ? 'on' : 'off'
  }, [animate])
  return {
    animate,
    reduced,
    toggle: () => {
      if (forced) localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, 'on')
      listeners.forEach((f) => f())
    },
  }
}
