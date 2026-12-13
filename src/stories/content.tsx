import type { CSSProperties, ReactNode } from 'react'
import { Icon, Mark, type IconName } from '../icons'
import { Odometer } from '../phone/Odometer'

export type Slide = { tone: string; title: string; text: string; art: (now: boolean) => ReactNode; link?: [hash: string, label: string] }
export type Story = { id: string; name: string; cover: ReactNode; slides: Slide[] }

const DAYS = [22, 9, 30, 14, 41, 18, 6, 25, 12, 34, 28, 100, 46, 20, 8, 31, 16, 24, 55, 38, 12, 19, 62, 40, 4, 7, 15, 26, 33, 21, 48]
const at = (i: number, more?: object) => ({ '--i': i, ...more }) as CSSProperties

// The card engraving, once as a plain line drawing.
const ROSE = Array.from({ length: 16 }, (_, k) =>
  Array.from({ length: 121 }, (_, a) => {
    const t = (a / 120) * Math.PI * 2
    const r = (40 + k * 8) * (1 + 0.17 * Math.sin(7 * t + k * 0.16) + 0.06 * Math.cos(12 * t - k * 0.2))
    return `${a ? 'L' : 'M'}${(Math.cos(t) * r).toFixed(1)} ${(Math.sin(t) * r).toFixed(1)}`
  }).join(''),
)
const Rose = ({ every = 1 }: { every?: number }) => (
  <svg className="st-rose" viewBox="-200 -200 400 400">
    {ROSE.filter((_, i) => i % every === 0).map((d, i) => (
      <path key={i} d={d} style={at(i)} />
    ))}
  </svg>
)
const MiniCard = ({ look, i }: { look: string; i: number }) => (
  <div className={`sa-card ${look}`} style={at(i)}>
    <Rose every={2} />
    <b>mivo</b>
    <Mark size={20} />
  </div>
)

export const STORIES: Story[] = [
  {
    id: 'monat',
    name: 'Dezember',
    cover: <Rose every={5} />,
    slides: [
      { tone: 'wine', title: 'Dein Dezember in fünf Bildern.', text: 'So könnte dein Monat in Mivo aussehen. Mit Beispieldaten.', art: () => <Rose /> },
      {
        tone: 'paper',
        title: 'Der 12. war dein teuerster Tag.',
        text: '86,40 €, fast alles für Geschenke.',
        art: () => (
          <div className="st-days">
            {DAYS.map((d, i) => (
              <i key={i} className={i === 11 ? 'top' : ''} style={{ height: `${d}%`, ...at(i) }} />
            ))}
          </div>
        ),
      },
      {
        tone: 'gold',
        title: 'Vierzehn Flat Whites.',
        text: '49 € im Café. 2,45 € davon kamen zurück.',
        art: () => (
          <div className="st-cups">
            {DAYS.slice(0, 14).map((_, i) => (
              <span key={i} style={at(i)}>
                <Icon name="cup" size={52} strokeWidth={1.5} />
              </span>
            ))}
          </div>
        ),
      },
      {
        tone: 'ink',
        title: 'So viel Cashback gab es zurück.',
        text: 'Supermarkt und Café lagen vorn.',
        art: (now) => (
          <div className="st-back">
            <Odometer cents={1240} run={now} />
            {DAYS.slice(0, 9).map((d, i) => (
              <i key={i} style={at(i, { '--x': `${(i * 37) % 88}%`, '--s': 0.7 + (d % 7) / 10 })}>
                <Mark size={20} />
              </i>
            ))}
          </div>
        ),
      },
      {
        tone: 'rose',
        title: 'Im Juni reicht es für den Urlaub.',
        text: 'Noch 540 €, bei 90 € im Monat.',
        art: () => (
          <svg className="st-ring" viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="82" />
            <circle cx="100" cy="100" r="82" pathLength="1" />
            <text x="100" y="116">
              64 %
            </text>
          </svg>
        ),
        link: ['#pockets', 'Selbst ausrechnen'],
      },
    ],
  },
  {
    id: 'karten',
    name: 'Karten',
    cover: <span className="sc-card" />,
    slides: [
      {
        tone: 'wine',
        title: 'Drei Karten aus Metall.',
        text: 'Bordeaux für jeden Tag, Gold zum Sparen, Graphit fürs Netz.',
        art: () => (
          <div className="sa-fan">
            {['graphite', 'gold', 'bordeaux'].map((l, i) => (
              <MiniCard key={l} look={l} i={i} />
            ))}
          </div>
        ),
      },
      {
        tone: 'ink',
        title: 'Verlegt? Ausschalten.',
        text: 'Ein Tipp sperrt die Karte, der nächste weckt sie wieder auf.',
        art: () => (
          <div className="sa-lock">
            <MiniCard look="bordeaux" i={0} />
            <span className="lock-track">
              <i />
            </span>
          </div>
        ),
        link: ['#karte', 'Karten ansehen'],
      },
    ],
  },
  {
    id: 'cashback',
    name: 'Cashback',
    cover: <Icon name="percent" size={30} strokeWidth={2.4} />,
    slides: [
      {
        tone: 'gold',
        title: 'Geld zurück, wo du es willst.',
        text: 'Drei Kategorien im Monat. Du suchst sie aus, nicht wir.',
        art: () => (
          <div className="sa-cats">
            {(
              [
                ['cart', '3 %'],
                ['cup', '5 %'],
                ['film', '6 %'],
              ] as [IconName, string][]
            ).map(([n, p], i) => (
              <span key={n} style={at(i)}>
                <Icon name={n} size={40} />
                <b>{p}</b>
              </span>
            ))}
          </div>
        ),
        link: ['#cashback', 'Kategorien wählen'],
      },
    ],
  },
  {
    id: 'ai',
    name: 'Mivo AI',
    cover: <Icon name="spark" size={32} strokeWidth={2} />,
    slides: [
      {
        tone: 'ink',
        title: 'Frag dein Geld.',
        text: 'Mivo AI antwortet mit deinen Zahlen.',
        art: () => (
          <div className="sa-chat">
            <p style={at(0)}>Kann ich mir ein Wochenende für 300 € leisten?</p>
            <p style={at(3)}>Ja. Am 31. sind es dann noch 1.695,30 €.</p>
            <p style={at(6)}>Und welche Abos nutze ich kaum?</p>
            <p style={at(9)}>Zwei. Das Fitnessstudio hast du seit 7 Wochen nicht besucht.</p>
          </div>
        ),
        link: ['#mivo-ai', 'Frage stellen'],
      },
    ],
  },
  {
    id: 'pockets',
    name: 'Pockets',
    cover: <span className="sc-coin"><Mark size={19} /></span>,
    slides: [
      {
        tone: 'paper',
        title: 'Eine Münze, ein Monat.',
        text: 'Leg fest, wie viel du zur Seite legst, und sieh, wann es reicht.',
        art: () => (
          <div className="sa-pile">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <i key={i} style={at(i)}>
                <Mark size={40} />
              </i>
            ))}
          </div>
        ),
        link: ['#pockets', 'Ziel ausrechnen'],
      },
    ],
  },
  {
    id: 'mivo',
    name: 'Über Mivo',
    cover: <Mark size={27} />,
    slides: [
      {
        tone: 'rose',
        title: 'Noch ist Mivo ein Konzept.',
        text: 'Es gibt keine fertige App und kein Konto. Wir wollen erst wissen, ob du so etwas brauchst.',
        art: () => (
          <div className="sa-mark">
            <Mark size={150} />
          </div>
        ),
        link: ['#warteliste', 'Platz sichern'],
      },
    ],
  },
]
