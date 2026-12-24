import { memo } from 'react'
import { WEAR, paint } from './art'
import { Ref } from './Blocks'
import { isLatin1 } from './lettering'
import s from './cover.module.css'

// The one brush every painting shares: it frays the edges and leaves dry streaks in the paint.
export const Brush = () => (
  <svg className={s.defs} width="0" height="0" aria-hidden="true" focusable="false">
    <filter id="pp-gouache" x="-2%" y="-2%" width="104%" height="104%">
      <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="4" result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="paint" />
      <feTurbulence type="fractalNoise" baseFrequency=".02 .4" numOctaves="3" seed="8" />
      <feColorMatrix values="0 0 0 0 .97  0 0 0 0 .92  0 0 0 0 .8  -5 0 0 0 1.62" />
      <feComposite in2="paint" operator="arithmetic" k1=".42" result="dry" />
      <feMerge>
        <feMergeNode in="paint" />
        <feMergeNode in="dry" />
      </feMerge>
    </filter>
  </svg>
)

const Painting = memo(function Painting({ scene, className }) {
  return (
    <svg className={className} viewBox="0 0 400 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <g filter="url(#pp-gouache)">
        {paint(scene).map((p, i) => (
          <path key={i} d={p.d} opacity={p.o} style={{ fill: `var(--a-${p.fill})` }} />
        ))}
      </g>
    </svg>
  )
})

const Wear = memo(function Wear({ back }) {
  return (
    <span className={s.wear} data-back={back || undefined} aria-hidden="true">
      <i className={s.bent} />
      <svg viewBox="0 0 400 640" preserveAspectRatio="none" focusable="false">
        <path d={WEAR.faint} opacity=".3" />
        <path d={WEAR.folds} opacity=".72" />
        <path d={WEAR.flecks} opacity=".8" />
        <path d={WEAR.crease} opacity=".92" />
      </svg>
      <i className={s.glint} />
    </span>
  )
})

const units = (n) => ({ fontSize: `calc(var(--u) * ${n})` })

// Tag names differ between the document, where the name is the heading, and the book, which is a picture of it.
export const Cover = memo(function Cover({ book, doc }) {
  const { lettering, byline, title, author, strapline, scene } = book
  const Name = doc ? 'h1' : 'p'
  const heading = author ? 'p' : Name
  const Title = heading
  return (
    <div className={s.cover} data-scene={scene}>
      <Painting scene={scene} className={s.art} />
      <i className={s.veil} aria-hidden="true" />
      <div className={s.words}>
        {byline && (
          <Name className={s.author} aria-label={doc ? author : undefined} style={units(byline.size)}>
            <span style={{ '--squeeze': byline.squeeze }}>{author}</span>
          </Name>
        )}
        <Title className={s.title} data-other={!lettering.latin || undefined} aria-label={doc ? title : undefined} style={units(lettering.size)}>
          {lettering.lines.map((l, i) => (
            <span key={i}>{l}</span>
          ))}
        </Title>
        {strapline && (
          <p className={s.strapline} data-long={strapline.length > 80 || undefined}>
            <span>{strapline}</span>
          </p>
        )}
      </div>
      <Wear />
    </div>
  )
})

export const Inside = memo(function Inside({ note, back }) {
  return (
    <div className={s.inside} data-back={back || undefined}>
      {note && (
        <div className={s.reader} dir="ltr">
          <p>To the reader</p>
          <p>{note}</p>
        </div>
      )}
    </div>
  )
})

export const BackCover = memo(function BackCover({ book, doc }) {
  const { email, links, title, name, strapline, blurb, scene, lettering } = book
  const [user, domain] = email.split('@')
  const longest = Math.max(user.length, (domain || '').length + 1)
  const Head = doc ? 'h2' : 'p'
  return (
    <div className={s.back} data-bare={(!strapline && !blurb) || undefined} id={doc ? 'back' : undefined} tabIndex={doc ? -1 : undefined}>
      <Painting scene={scene} className={s.backArt} />
      <div className={s.backWords} data-quiet={(!links.length && !email) || undefined}>
        <Head className={s.backTitle} data-other={!lettering.latin || undefined} data-long={title.length > 34 || undefined}>
          {title}
        </Head>
        {strapline && <p className={s.quote}>{strapline}</p>}
        {blurb && links.length <= 8 && <p className={s.blurb}>{blurb}</p>}
        {email && (
          <div className={s.sticker}>
            <Ref twin="back:email" href={`mailto:${email}`}>
              <b>Write to</b>
              <span style={{ '--n': Math.min(17, Math.max(9, longest)) }}>
                {user}
                <wbr />@{domain}
              </span>
            </Ref>
          </div>
        )}
        {links.length > 0 && (
          <ul className={s.links} data-many={links.length > 8 ? 'crowd' : links.length > 3 || undefined}>
            {links.map((l, i) => (
              <li key={i}>
                <Ref twin={`back:${i}`} href={l.href}>
                  <b>{l.label}</b>
                  <span>{l.text}</span>
                </Ref>
              </li>
            ))}
          </ul>
        )}
        <p className={s.colophon}>
          <span data-other={!isLatin1(name) || undefined}>{name}</span>
          <i>Complete and unabridged</i>
        </p>
      </div>
      <Wear back />
    </div>
  )
})
