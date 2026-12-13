import { useState, type CSSProperties } from 'react'
import { Odometer, euro } from '../phone/Odometer'
import { Title } from '../Title'
import { useInView } from '../useInView'

// end: last month that still has to be paid after cancelling today.
const LIST = [
  { id: 'strom', name: 'Strom', cents: 6800, end: 3 },
  { id: 'netz', name: 'Internet', cents: 3999, end: 6 },
  { id: 'handy', name: 'Handy', cents: 1999, end: 4 },
  { id: 'fit', name: 'Fitnessstudio', cents: 2490, end: 2 },
  { id: 'video', name: 'Videoabo', cents: 1299, end: 1 },
]
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']

export function Contracts() {
  const [off, setOff] = useState<string[]>(['fit'])
  const [ref, seen] = useInView<HTMLDivElement>()
  const saved = LIST.filter((c) => off.includes(c.id)).reduce((s, c) => s + c.cents * (12 - c.end), 0)
  const year = LIST.reduce((s, c) => s + c.cents * 12, 0)
  return (
    <section className="con" id="vertraege">
      <div className="con-head">
        <Title text="Alle Verträge in einem Jahr." />
        <p>Schalte einen Vertrag ab. Du siehst, wie lange er noch läuft und was danach bei dir bleibt.</p>
      </div>
      <div className={`con-board${seen ? ' is-in' : ''}`} ref={ref}>
        <div className="con-months" aria-hidden="true">
          {MONTHS.map((m) => (
            <span key={m}>{m.slice(0, 3)}</span>
          ))}
        </div>
        {LIST.map((c, i) => {
          const cut = off.includes(c.id)
          return (
            <button
              key={c.id}
              type="button"
              role="switch"
              aria-checked={!cut}
              className="con-row"
              style={{ '--end': c.end / 12, '--i': i } as CSSProperties}
              onClick={() => setOff(cut ? off.filter((x) => x !== c.id) : [...off, c.id])}
            >
              <span className="con-name">
                {c.name}
                <small>{cut ? `läuft bis Ende ${MONTHS[c.end - 1]}` : `${euro(c.cents)} € im Monat`}</small>
              </span>
              <span className="con-track">
                <span className="con-free">
                  <span>+{euro(c.cents * (12 - c.end))} €</span>
                </span>
                <span className="con-bar" />
              </span>
              <span className="lock-track">
                <i />
              </span>
            </button>
          )
        })}
        <div className="con-sum">
          <p>
            Verträge im Jahr
            <b>{euro(year - saved)} €</b>
          </p>
          <p className="con-saved">
            Bleibt bei dir
            <Odometer cents={saved} run={seen} />
          </p>
        </div>
      </div>
      <p className="con-note">Beispieldaten mit angenommenen Laufzeiten. Teil des Konzepts.</p>
    </section>
  )
}
