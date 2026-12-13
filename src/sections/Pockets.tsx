import { useState, type CSSProperties } from 'react'
import { Title } from '../Title'
import { useInView } from '../useInView'
import { CoinPocket } from './CoinPocket'

const GOALS = [
  { name: 'Urlaub', goal: 1500, have: 960, start: 90 },
  { name: 'Neues Rad', goal: 900, have: 216, start: 60 },
  { name: 'Notgroschen', goal: 3000, have: 1230, start: 120 },
]
const MIN = 25
const MAX = 400

export function Pockets({ animate }: { animate: boolean }) {
  const [pick, setPick] = useState(0)
  const [rate, setRate] = useState(GOALS[0].start)
  const [ref, seen] = useInView<HTMLDivElement>()
  const g = GOALS[pick]
  const open = g.goal - g.have
  const months = Math.ceil(open / rate)
  // The date only appears once the section is on screen, so the prerendered page never shows an old one.
  const when = () => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth() + months, 1).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })
  }

  return (
    <section className="pock" id="pockets">
      <div className="pock-left">
        <Title text="Jedes Ziel bekommt seine Tasche." />
        <p className="pock-lead">Lege Geld in Pockets zur Seite und sieh, wann es reicht.</p>
        <div className="goals" role="group" aria-label="Sparziel wählen">
          {GOALS.map((x, i) => {
            const p = x.have / x.goal
            return (
              <button
                key={x.name}
                type="button"
                aria-pressed={i === pick}
                onClick={() => {
                  setPick(i)
                  setRate(x.start)
                }}
              >
                <svg viewBox="0 0 100 100" aria-hidden="true">
                  <circle cx="50" cy="50" r="41" />
                  <circle cx="50" cy="50" r="41" pathLength="1" style={{ strokeDashoffset: seen ? 1 - p : 1 }} />
                  <text x="50" y="58">
                    {Math.round(p * 100)} %
                  </text>
                </svg>
                <span>{x.name}</span>
                <small>{x.goal.toLocaleString('de-DE')} €</small>
              </button>
            )
          })}
        </div>
        <label className="range">
          <span>
            Im Monat <output>{rate} €</output>
          </span>
          <input type="range" min={MIN} max={MAX} step={5} value={rate} onChange={(e) => setRate(+e.target.value)} style={{ '--v': (rate - MIN) / (MAX - MIN) } as CSSProperties} />
        </label>
        <p className="pock-result" role="status">
          <strong>{months === 1 ? 'Noch 1 Monat' : `Noch ${months} Monate`}</strong>
          <span>
            Es fehlen {open.toLocaleString('de-DE')} €. {seen && `Geschafft im ${when()}.`} Beispielrechnung ohne Zinsen.
          </span>
        </p>
      </div>
      <div className="pock-right" ref={ref}>
        <CoinPocket count={months} share={rate / open} animate={animate} run={seen} />
        <p>Eine Münze ist eine Monatsrate. Je mehr du zurücklegst, desto größer und weniger werden sie.</p>
      </div>
    </section>
  )
}
