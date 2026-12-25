// One sheet of photographic paper, the same on the line, in a tray and in the air between them.
// --dk-d, from 0 to 1, is how far it is developed; darkroom.module.css turns that into tones.
import { useEffect, useRef, useState } from 'react'
import s from './darkroom.module.css'

export function Picture({ sheet }) {
  const [bad, setBad] = useState(false)
  const el = useRef(null)
  const photo = sheet.photo && !bad
  // a picture that failed before the page's script had started has already told nobody
  useEffect(() => {
    if (sheet.photo && el.current?.complete && !el.current.naturalWidth) setBad(true)
  }, [sheet.photo])
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={el} className={photo ? `${s.img} ${s.photo}` : s.img} src={photo ? sheet.photo : sheet.pic} alt="" draggable={false} onError={photo ? () => setBad(true) : undefined} />
  )
}

export default function Print({ sheet, d, spot, away, className = '', style }) {
  return (
    <span
      className={`${s.print} ${className}`}
      data-kind={sheet.kind}
      data-wide={sheet.wide ? '' : undefined}
      data-spot={spot ? sheet.id : undefined}
      data-away={away ? '' : undefined}
      style={{ '--dk-d': d, ...style }}
      aria-hidden="true"
    >
      <span className={s.pic}>
        <Picture sheet={sheet} />
        {sheet.photo && <span className={s.dodge} />}
        <span className={s.title} style={{ '--fs': sheet.size }} dir="auto">
          {sheet.title}
        </span>
      </span>
      <span className={s.edge} dir="auto">
        {sheet.pencil}
      </span>
    </span>
  )
}
