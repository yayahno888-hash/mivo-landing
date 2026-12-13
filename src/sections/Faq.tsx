import { useState } from 'react'
import { Icon } from '../icons'
import { Title } from '../Title'

const LIST = [
  ['Gibt es Mivo schon?', 'Nein. Du siehst hier ein Konzept. Das Telefon auf dieser Seite kannst du bedienen, eine App zum Herunterladen gibt es noch nicht.'],
  ['Kann ich ein Konto eröffnen oder Geld einzahlen?', 'Nein. Mivo ist noch kein Finanzprodukt und nimmt kein Geld an. Falls dich jemand im Namen von Mivo um Geld bittet, ist das nicht echt.'],
  ['Was passiert mit meiner E-Mail-Adresse?', 'Wir speichern sie zusammen mit deinem Einverständnis, dem Zeitpunkt und deinen Antworten aus der Umfrage, falls du welche gegeben hast. Wir nutzen sie nur, um dir über Mivo zu schreiben. Abmelden kannst du dich jederzeit.'],
  ['Was soll Mivo kosten?', 'Das steht noch nicht fest. Genau deshalb fragen wir in der Umfrage, was dir Premium wert wäre.'],
  ['Sind die Zahlen auf dieser Seite echt?', 'Nein. Beträge, Cashback-Sätze, Verträge und Antworten von Mivo AI sind Beispiele. Sie zeigen, wie sich die App anfühlen soll.'],
  ['Wann geht es los?', 'Ein Datum nennen wir erst, wenn es eines gibt. Es hängt davon ab, wie viele Menschen Mivo wollen und wann die nötigen Genehmigungen da sind.'],
]

export function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <section className="faq" id="fragen">
      <Title text="Noch Fragen?" />
      <div className="faq-list">
        {LIST.map(([q, a], i) => (
          <div key={q} className={open === i ? 'is-open' : ''}>
            <h3>
              <button type="button" id={`q${i}`} aria-expanded={open === i} aria-controls={`a${i}`} onClick={() => setOpen(open === i ? null : i)}>
                {q}
                <Icon name="plus" size={28} />
              </button>
            </h3>
            <div className="faq-a" id={`a${i}`} role="region" aria-labelledby={`q${i}`} inert={open !== i}>
              <p>{a}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
