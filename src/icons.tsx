import type { SVGProps } from 'react'

const paths = {
  home: 'M4 11.2 12 4.5l8 6.7V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z M9.5 20v-5.5h5V20',
  percent: 'M18 6 6 18 M8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M16 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  send: 'M5 12h13 M12.5 6.5 18 12l-5.5 5.5',
  spark: 'M12 3.5c.8 5 3.5 7.7 8.5 8.5-5 .8-7.7 3.5-8.5 8.5-.8-5-3.5-7.7-8.5-8.5 5-.8 7.7-3.5 8.5-8.5z',
  cart: 'M4 5h2l2 10h9l2-7H7 M9.5 19.5h.01 M16 19.5h.01',
  cup: 'M6 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z M17 10.5h1.5a2 2 0 0 1 0 4H17 M9 3.5v2 M13 3.5v2',
  train: 'M7 4h10a2 2 0 0 1 2 2v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2z M5 11h14 M9 14h.01 M15 14h.01 M8 17l-2 3 M16 17l2 3',
  drop: 'M12 4s6 6.2 6 10a6 6 0 0 1-12 0c0-3.8 6-10 6-10z',
  film: 'M5 5h14v14H5z M9 5v14 M15 5v14 M5 12h14',
  fuel: 'M5 20V6a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v14 M4 20h11 M5 11h9 M14 9l3 2v6a1.5 1.5 0 0 0 3 0V9l-3-3',
  music: 'M9 17.5V6l10-2v11.5 M6.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M16.5 18a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  erase: 'M9 6h11v12H9l-5.5-6z M12.5 9.5l5 5 M17.5 9.5l-5 5',
  check: 'M5.5 12.5 10 17l8.5-9.5',
  plus: 'M12 5.5v13 M5.5 12h13',
  heart: 'M12 19.5S4.5 15 4.5 9.7A4 4 0 0 1 12 7.6a4 4 0 0 1 7.5 2.1C19.5 15 12 19.5 12 19.5z',
  down: 'M12 5v13 M6.5 12.5 12 18l5.5-5.5',
  play: 'M8 5.5v13l10.5-6.5z',
  card: 'M5 6h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z M3 10.5h18 M7 14.5h3',
  chart: 'M4 17.5 9.5 12l3.5 3.5L20 8 M15 8h5v5',
  doc: 'M7 3.5h7l4 4v13H7z M13.5 4v4H18 M10 12.5h5 M10 16h5',
  pocket: 'M4.5 4.5h15v9L12 20l-7.5-6.5z M4.5 8.5h15',
  pause: 'M8.5 6v12 M15.5 6v12',
} as const
export type IconName = keyof typeof paths

export function Icon({ name, size = 24, ...rest }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      <path d={paths[name]} />
    </svg>
  )
}

export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size * 1.3} height={size} viewBox="0 0 39 30" fill="currentColor" aria-hidden="true">
      <g transform="skewX(-17)">
        <rect x="9" y="2" width="7.5" height="26" rx="3.75" />
        <rect x="20" y="2" width="7.5" height="26" rx="3.75" />
        <rect x="31" y="7" width="7.5" height="21" rx="3.75" />
      </g>
    </svg>
  )
}
