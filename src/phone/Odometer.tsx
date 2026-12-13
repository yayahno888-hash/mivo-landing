import { useEffect, useState } from 'react'

const DIGITS = Array.from({ length: 10 }, (_, i) => i)

/** Amount whose digits roll like a counter drum. */
export function Odometer({ cents, run, from = 0 }: { cents: number; run: boolean; from?: number }) {
  const [shown, setShown] = useState(from)
  useEffect(() => {
    if (!run) return
    const id = setTimeout(() => setShown(cents), 60)
    return () => clearTimeout(id)
  }, [cents, run])
  const text = euro(cents)
  const now = euro(shown).padStart(text.length, '0').slice(-text.length)
  return (
    <span className="odo">
      <span className="sr">{text} €</span>
      <span aria-hidden="true" className="odo-row">
        {[...text].map((ch, i) =>
          /\d/.test(ch) ? (
            <span className="odo-col" key={text.length - i}>
              <span className="odo-strip" style={{ transform: `translateY(${-(Number(now[i]) || 0) * 10}%)`, transitionDelay: `${i * 45}ms` }}>
                {DIGITS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={text.length - i}>{ch}</span>
          ),
        )}
        <span className="odo-cur">€</span>
      </span>
    </span>
  )
}

export function euro(cents: number) {
  return (cents / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
