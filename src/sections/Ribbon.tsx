import { useEffect, useRef } from 'react'
import { Mark } from '../icons'

const ROWS = [
  ['Konto', 'Karte', 'Cashback', 'Pockets', 'Sparziele'],
  ['Mivo AI', 'Verträge', 'Abos', 'Investieren', 'Monatsstory'],
]

/** Two rows of features. They move only with the page, in opposite directions. */
export function Ribbon({ animate }: { animate: boolean }) {
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!animate) return
    const el = root.current!
    const rows = [...el.querySelectorAll<HTMLElement>('.ribbon-row')]
    let raf = 0
    let cur = NaN
    const tick = () => {
      const r = el.getBoundingClientRect()
      const want = (innerHeight - r.top) / (innerHeight + r.height)
      raf = requestAnimationFrame(tick)
      if (Math.abs(want - cur) < 0.0002) return
      cur = Number.isNaN(cur) ? want : cur + (want - cur) * 0.12
      rows.forEach((x, i) => (x.style.transform = `translate3d(${i ? -46 + cur * 34 : -6 - cur * 34}%,0,0)`))
    }
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf)
      if (e.isIntersecting) raf = requestAnimationFrame(tick)
    })
    io.observe(el)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
    }
  }, [animate])
  return (
    <section className="ribbon" ref={root} aria-label="Was Mivo kann">
      <ul className="sr">
        {ROWS.flat().map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
      {ROWS.map((row, i) => (
        <div className="ribbon-row" key={i} aria-hidden="true">
          {[0, 1].flatMap((k) =>
            row.map((w) => (
              <span key={w + k}>
                {w}
                <i>
                  <Mark size={26} />
                </i>
              </span>
            )),
          )}
        </div>
      ))}
    </section>
  )
}
