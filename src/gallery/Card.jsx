// One design as a card: its picture, name, number and one line. The whole card opens the design's page;
// a built design also offers its live demo directly.
import Link from 'next/link'
import Chip from './Chip'
import { Out } from './Icons'
import s from './gallery.module.css'

export default function Card({ card, preview, built, as: Heading = 'h3' }) {
  return (
    <li className={s.card}>
      <div className={s.tile}>
        {preview ? <img src={preview.src} width={preview.width} height={preview.height} alt="" loading="lazy" decoding="async" /> : <Chip colors={card.colors} number={card.number} />}
        {!built && <span className={s.badge}>Brief only</span>}
      </div>
      <div className={s.cardHead}>
        <Heading className={s.name}>
          <Link href={`/designs/${card.slug}`} prefetch={false} className={s.cardLink}>
            {card.name}
          </Link>
        </Heading>
        <span className={s.no}>{card.number}</span>
      </div>
      <p className={s.line}>{card.line}</p>
      {built && (
        <a className={s.demo} href={`/demo/${card.slug}`} aria-label={`Open the live demo of ${card.name}`}>
          Live demo <Out />
        </a>
      )}
    </li>
  )
}
