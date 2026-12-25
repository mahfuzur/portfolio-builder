// What hangs inside each panel. Anything marked data-item has to be looked at for a moment before its leaf opens.
import { Fragment, useCallback, useMemo, useState } from 'react'
import { bezier, oval, stem, whip } from './draw'
import { HALO, haloBox } from './frame'
import { clamp, reach } from './growth'
import { inFedero, medallion, width } from './letters'
import { Bloom, Rosette, plantStyles as p } from './plants'
import { planRing } from './stems'
import { Ring, Tendril } from './Vine'
import s from './nouveau.module.css'

const NICHES = 9
const RINGED = oval(2.7)

export const lettered = (text) => (inFedero(text) ? s.lettered : `${s.lettered} ${s.other}`)

const Link = ({ href, children, ...rest }) => (href ? <a href={href} {...rest}>{children}</a> : children)

// a little leaf between two things that are said
const Sprig = () => (
  <svg className={s.sprig} viewBox="-60 -14 120 28" aria-hidden="true">
    <path className={p.stalk} d="M-54 4C-40-8-22-6 0 2C22 10 40 8 54-4" />
    <g transform="translate(-6 0) rotate(-162) scale(.5)"><use href="#an-lens" /></g>
    <g transform="translate(6 3) rotate(12) scale(.5 -.5)"><use href="#an-lens" /></g>
    <circle className={p.outlinedRose} cx="0" cy="2" r="4.5" />
  </svg>
)

// the leaf halo: two garlands inside a ring of gold, grown once when the page opens
export function Halo({ lettering, live, engine, phone }) {
  const { a, b, lines, size } = lettering
  const box = haloBox(lettering)
  const { ring, band, tendril } = useMemo(() => {
    const ring = planRing({ a: a + 36, b: b + 36, leaves: Math.round((a + b) / 26), plant: 'halo', half: 3.6 })
    ring.forEach((st) => st.nodes.forEach((n) => (n.sym = n.i % 3 === 1 ? 'halo-2' : 'halo')))
    const band = planRing({ a: a + 14, b: b + 14, leaves: 0, half: 1, gap: 0 }).map((st) => ({ ...st, w: st.w.map(() => 6.5) }))
    const start = [...bezier([14, b + 36], [70, b + 66], [a * 0.62, b + 28], [a + 6, b + 66], 20)]
    // on a phone it stops short of the words
    const fall = phone
      ? whip(a + 6, b + 66, 0.72, 176, 0.006, 0.09, 2.2)
      : [...bezier([a + 6, b + 66], [a + 60, b + 106], [a + 12, b + 170], [a + 34, b + 232], 20), ...whip(a + 34, b + 232, 1.1, 120, 0.004, 0.15, 2.4).slice(1)]
    const down = [...start, ...fall.slice(1)]
    return { ring, band, tendril: stem(down, (u) => 3.4 * (1.1 - 0.8 * u), 5) }
  }, [a, b, phone])
  const pace = useCallback((at) => {
    const u = clamp((at.since - 0.15) / 2)
    return u * u * (3 - 2 * u)
  }, [])
  const fall = useCallback((at) => {
    const u = clamp((at.since - 1.75) / 1.1)
    return 1 - (1 - u) ** 2
  }, [])
  return (
    <div className={s.halo} style={{ '--ratio': `${box.w} / ${box.h}` }}>
      <svg className={s.disc} viewBox={`${-box.w / 2} ${-box.h / 2} ${box.w} ${box.h}`} aria-hidden="true">
        <ellipse className={s.discFill} rx={a + 14} ry={b + 14} />
        <ellipse className={s.discLine} rx={a - 3} ry={b - 3} />
      </svg>
      <Ring ring={ring} band={band} live={live} engine={engine} pace={pace} className={s.garland} view={`${-box.w / 2} ${-box.h / 2} ${box.w} ${box.h}`} crown={`translate(0 ${-(b + 34)})`}>
        <g transform="translate(-34 4) scale(.7)"><Rosette /></g>
        <g transform="translate(34 4) scale(.7)"><Rosette /></g>
        <Rosette scale={1.05} />
      </Ring>
      <svg className={s.garland} viewBox={`${-box.w / 2} ${-box.h / 2} ${box.w} ${box.h}`} aria-hidden="true">
        <Tendril line={tendril} live={live} engine={engine} pace={fall} />
        <g transform={`translate(0 ${b + 34})`}>
          <circle className={p.outlinedGold} r="13" />
          <circle className={p.outlinedRose} r="6" />
        </g>
      </svg>
      <h1 id="about-title" className={lettered(lines.join(''))} style={{ '--size': size / box.w }}>
        {lines.map((l, i) => (
          <Fragment key={i}>
            <span>{l}</span>
            {i < lines.length - 1 && !l.endsWith('-') && ' '}
          </Fragment>
        ))}
      </h1>
    </div>
  )
}

export function About({ panel, live, engine, mode }) {
  const { label, place, sentence, paras, asides } = panel
  return (
    <>
      <Halo lettering={panel.lettering} live={live} engine={engine} phone={mode === 'phone'} />
      {!panel.bare && (
        <div className={s.words}>
          {(label || place) && (
            <p className={s.label}>
              {label && <span className={lettered(label)}>{label}</span>}
              {place && <em>{place}</em>}
            </p>
          )}
          {sentence && <p className={s.sentence}>{sentence}</p>}
          {(paras.length > 0 || asides.length > 0) && <Sprig />}
          {paras.map((t, i) => <p key={i} data-item="">{t}</p>)}
          {asides.map((a) => (
            <div key={a.name} data-item="" className={s.aside}>
              <h2 className={s.lettered}>{a.name}</h2>
              <p>{a.text}</p>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

const Cartouche = ({ job }) => {
  const small = !job.summary && !job.highlights.length
  return (
    <li className={small ? `${s.job} ${s.small}` : s.job} data-item="" data-hang="">
      <svg className={s.oval} viewBox="-100 -100 200 200" preserveAspectRatio="none" aria-hidden="true">
        <path className={s.ovalInk} d={RINGED} />
        <path className={s.ovalGold} d={RINGED} />
      </svg>
      <article>
        {job.when && <p className={s.when}><bdi dir="ltr">{job.when}</bdi></p>}
        <h3 className={lettered(job.name)}><Link href={job.url}>{job.name}</Link></h3>
        {job.position && <p className={s.role}>{job.position}</p>}
        {job.summary && <p>{job.summary}</p>}
        {job.highlights.length > 0 && (
          <ul>
            {job.highlights.map((h, i) => <li key={i}>{h}</li>)}
          </ul>
        )}
      </article>
    </li>
  )
}

export const Experience = ({ panel }) => (
  <>
    {panel.over && <p className={`${s.span} ${lettered(panel.over)}`} aria-hidden="true">{panel.over}</p>}
    <ol className={s.jobs}>
      {panel.jobs.map((j, i) => <Cartouche key={i} job={j} />)}
    </ol>
  </>
)

// A niche: a pointed arch over a rounded sill, stretched to the height of its row.
const NICHE = 'M50 0.6C74 1 98 11 98.6 27C99.4 44 95 62 96.4 80C97 93 82 99.4 50 99.4C18 99.4 3 93 3.6 80C5 62 .6 44 1.4 27C2 11 26 1 50 .6Z'

const Niche = ({ project: q, wide, eyebrow }) => (
  <li className={wide ? `${s.niche} ${s.wide}` : s.niche} data-item="" data-own="">
    <svg className={s.nicheShape} viewBox={wide ? '-100 -100 200 200' : '0 0 100 100'} preserveAspectRatio="none" aria-hidden="true">
      <path className={s.nicheInk} d={wide ? RINGED : NICHE} />
      <path className={s.nicheGold} d={wide ? RINGED : NICHE} />
    </svg>
    <svg className={s.nicheFlower} viewBox="-60 -70 120 84" aria-hidden="true">
      <g className={p.moves}><Bloom plant="poppy" /></g>
    </svg>
    <article>
      {(eyebrow || q.when) && <p className={s.when}><bdi dir="ltr">{eyebrow || q.when}</bdi></p>}
      <h3 className={lettered(q.name)} style={{ '--long': Math.max(...q.name.split(/\s+/).map(width)).toFixed(2) }}><Link href={q.url}>{q.name}</Link></h3>
      {(q.text || q.description) && <p>{q.text || q.description}</p>}
    </article>
  </li>
)

export function Projects({ panel, live }) {
  const [all, setAll] = useState(false)
  const { projects, side } = panel
  const more = live && !all && projects.length > NICHES
  const shown = more ? projects.slice(0, NICHES) : projects
  return (
    <>
      {shown.length > 0 && (
        <ul className={s.niches}>
          {shown.map((q, i) => <Niche key={i} project={q} />)}
        </ul>
      )}
      {more && (
        <button type="button" className={`${s.more} ${s.lettered}`} onClick={() => setAll(true)}>
          More work <span>({projects.length - NICHES})</span>
        </button>
      )}
      {side && (
        <ul className={s.niches}>
          <Niche project={side} wide eyebrow="On the side" />
        </ul>
      )}
    </>
  )
}

export const Skills = ({ panel }) => (
  <>
    {panel.groups.map((g, i) => (
      <section key={i} className={s.group} data-item="">
        {g.name && <h3 className={lettered(g.name)}>{g.name}</h3>}
        <ul>
          {g.items.map((t, j) => {
            const m = medallion(t)
            return <li key={j} style={{ '--d': m.d, '--fs': m.size }} className={j % 2 ? s.low : undefined}><span>{t}</span></li>
          })}
        </ul>
      </section>
    ))}
    {panel.how && (
      <div className={s.how} data-item="">
        <Sprig />
        <h3 className={s.lettered}>How I work</h3>
        <p>{panel.how}</p>
      </div>
    )}
  </>
)

export const Education = ({ panel }) => (
  <>
    <svg className={s.fan} viewBox="-104 -92 208 136" aria-hidden="true">
      <path className={p.stalk} d="M0 42C-7 26 5 14 0-4" />
      <g transform="translate(0 20) rotate(-90) scale(1.5 1.7)"><use href="#an-ginkgo" /></g>
    </svg>
    <ul className={s.studies}>
      {panel.studies.map((e, i) => (
        <li key={i} data-item="">
          <h3 className={lettered(e.title)}><Link href={e.url}>{e.title}</Link></h3>
          {(e.by || e.when) && <p>{e.by}{e.by && e.when && ' '}{e.when && <em><bdi dir="ltr">{e.when}</bdi></em>}</p>}
        </li>
      ))}
    </ul>
  </>
)

export function Contact({ panel, live, engine, mode, wreath }) {
  const phone = mode === 'phone'
  const { w, h } = wreath
  const ring = useMemo(() => planRing({ a: w / 2 - (phone ? 26 : 42), b: h / 2 - (phone ? 26 : 42), leaves: Math.round((w + h) / (phone ? 38 : 50)), plant: 'laurel', half: phone ? 2.3 : 3.2, out: 1.05, gap: -0.1 }), [w, h, phone])
  const pace = useCallback((at, el) => {
    const box = el.getBoundingClientRect()
    return reach(at, box.bottom + at.here, 0.72)
  }, [])
  return (
    <>
      {panel.next && <p className={`${s.sentence} ${s.next}`} data-item="">{panel.next}</p>}
      <div className={s.wreath} data-wreath="">
        <Ring ring={ring} live={live} engine={engine} pace={pace} className={s.laurels} view={`${-w / 2} ${-h / 2} ${w} ${h}`} stretch scale={phone ? 0.6 : 0.86} crown={`translate(0 ${-h / 2 + (phone ? 26 : 42)}) scale(${phone ? 0.5 : 0.72})`}>
          <Rosette />
        </Ring>
        <ul>
          {panel.links.map((l, i) => (
            <li key={i} data-item="">
              <a href={l.href}>
                <b className={lettered(l.label)}>{l.label}</b>{' '}
                <span>{l.text}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
