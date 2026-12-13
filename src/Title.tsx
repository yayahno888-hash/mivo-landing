import type { CSSProperties } from 'react'
import { useInView } from './useInView'

/** Section heading that rises word by word when it enters the screen. */
export function Title({ text, id }: { text: string; id?: string }) {
  const [ref, seen] = useInView<HTMLHeadingElement>('0px 0px -12% 0px')
  return (
    <h2 ref={ref} id={id} className={`title${seen ? ' is-in' : ''}`}>
      {text.split(' ').map((w, i) => (
        <span className="w" key={i}>
          <span style={{ '--i': i } as CSSProperties}>{w}</span>{' '}
        </span>
      ))}
    </h2>
  )
}
