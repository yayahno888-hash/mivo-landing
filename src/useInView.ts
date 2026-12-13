import { useEffect, useRef, useState } from 'react'

/** True once the element has entered the screen. */
export function useInView<T extends HTMLElement>(margin = '0px 0px -22% 0px') {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        setSeen(true)
        io.disconnect()
      },
      { rootMargin: margin },
    )
    io.observe(ref.current!)
    return () => io.disconnect()
  }, [margin])
  return [ref, seen] as const
}
