import { useEffect, useRef, useState } from 'react'
import { Title } from '../Title'

const RULES = [
  ['Deine Zahlen bleiben deine.', 'Was du kaufst, wollen wir nicht an Werbefirmen weitergeben.'],
  ['Auf geht es nur mit dir.', 'Finger oder Gesicht sollen die App öffnen. Kein Passwort, das jemand erraten kann.'],
  ['Karte weg, Karte aus.', 'Sperren soll mit einem Tipp gehen, ohne Anruf und ohne Warteschleife.'],
]
const ROWS = [
  ['Miete', '−612,00 €'],
  ['Supermarkt', '−42,80 €'],
  ['Cashback', '+12,40 €'],
]
const HOLD = 850

// A fingerprint drawn like the card engraving: nested lines with small gaps.
const RIDGES = Array.from({ length: 10 }, (_, k) => {
  const from = k % 2 ? 0.35 + k * 0.5 : 2.1 + k * 0.7
  const span = k < 2 ? 4.6 : 5.35 + (k % 3) * 0.22
  return Array.from({ length: 73 }, (_, a) => {
    const t = from + (a / 72) * span
    const r = (7 + k * 8.6) * (1 + 0.035 * Math.sin(5 * t + k * 0.7))
    return `${a ? 'L' : 'M'}${(Math.cos(t) * r * 0.82).toFixed(1)} ${(Math.sin(t) * r * 1.08 + k * 0.8).toFixed(1)}`
  }).join('')
})
const Print = ({ className }: { className: string }) => (
  <svg className={className} viewBox="-100 -112 200 224" aria-hidden="true">
    {RIDGES.map((d, i) => (
      <path key={i} d={d} />
    ))}
  </svg>
)

export function Principles({ animate }: { animate: boolean }) {
  const [held, setHeld] = useState(false)
  const [open, setOpen] = useState(false)
  const timer = useRef(0)
  /** The press that opened the figures must not close them again when the finger lifts. */
  const fresh = useRef(false)
  useEffect(() => () => clearTimeout(timer.current), [])

  const press = () => {
    if (open || !animate) return
    setHeld(true)
    timer.current = window.setTimeout(() => {
      fresh.current = true
      setHeld(false)
      setOpen(true)
    }, HOLD)
  }
  const release = () => {
    clearTimeout(timer.current)
    setHeld(false)
  }

  return (
    <section className="prin" id="prinzipien">
      <div className="prin-left">
        <Title text="Dein Geld geht nur dich etwas an." />
        <dl>
          {RULES.map(([t, d]) => (
            <div key={t}>
              <dt>{t}</dt>
              <dd>{d}</dd>
            </div>
          ))}
        </dl>
        <p className="prin-note">Konzept: So planen wir Mivo. Zusagen können wir davon noch nichts.</p>
      </div>
      <div className={`safe${open ? ' is-open' : ''}${held ? ' is-held' : ''}`}>
        <div className="safe-top">
          <div className="safe-data" aria-hidden={!open}>
            <span>Kontostand</span>
            <strong>2.847,30 €</strong>
            <ul>
              {ROWS.map(([n, v]) => (
                <li key={n}>
                  {n} <b>{v}</b>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <button
          type="button"
          aria-pressed={open}
          aria-label="Beispielzahlen anzeigen"
          onPointerDown={press}
          onPointerUp={release}
          onPointerLeave={release}
          onPointerCancel={release}
          onContextMenu={(e) => e.preventDefault()}
          onClick={(e) => {
            if (fresh.current) fresh.current = false
            // Keyboard and screen readers open it with a plain click.
            else if (open || !animate || e.detail === 0) setOpen(!open)
          }}
        >
          <Print className="print" />
          <Print className="print print-ink" />
        </button>
        <p className="safe-hint">
          <span aria-hidden={open}>{animate ? 'Finger drauf und halten' : 'Tippen zum Öffnen'}</span>
          <span aria-hidden={!open}>Tippen zum Verbergen</span>
        </p>
      </div>
    </section>
  )
}
