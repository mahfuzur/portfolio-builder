import { cut, em, sizes, LEAD } from './fit'
import Box from './Box'
import Cut from './Cut'
import s from './poster.module.css'

const COS = { d: 0.9397, t: 0.9397, p: 0.9781 }
const HAS_ROWS = ['work', 'projects', 'skills', 'education', 'contact']

// Where the slogan is pinned, how far right it may run, and how low the last leaning line may start, per width.
const PLACES = {
  about: { d: { x: 4.5, y: 31, xmax: 87, low: 80.5 }, t: { x: 3, y: 31, xmax: 79, low: 85 }, p: { x: 1.4, y: 17, xmax: 38, low: 46 } },
  bare: { d: { x: 9, y: 29, xmax: 92, low: 72 }, t: { x: 7.5, y: 31, xmax: 79, low: 82 }, p: { x: 2, y: 11, xmax: 37, low: 45 } },
  rows: { d: { x: 9, y: 26, xmax: 92, low: 81.5 }, t: { x: 7.5, y: 27, xmax: 79, low: 82 }, p: { x: 2, y: 9.5, xmax: 37, low: 47 } },
}
const GAP = { d: 2.4, t: 2.6, p: 1.4 }

// How deep the lines under the slogan are: [one row, all of them]
function rowsOf(sheet, tier) {
  const n = sheet.links ? sheet.links.length : sheet.items.length
  const at = { d: 0, t: 1, p: 2 }[tier]
  if (sheet.key === 'work') return [[5.5, 5.8, 4.6][at], n]
  if (sheet.key === 'skills') return [[7.8, 8.2, n > 3 ? 5.8 : 7.4][at], n]
  if (sheet.key === 'education') return [[[16, 12, 9.4], [15, 12, 9.4], [9.4, 8.4, 7]][at][n - 1], n]
  if (sheet.key === 'contact') return [[[7, 6.8, 6.6, 6, 5.5], [8, 7.6, 7, 6.2, 5.8], [5.6, 5.4, 5, 4.6, 4.5]][at][n - 1], Math.max(3, n + 0.1)]
  if (sheet.key === 'projects') return tier === 'p' ? [n > 2 ? 15 : 17.6, n > 2 ? 2 : 1] : [n > 3 ? [18.4, 17.8][at] : [21.5, 23.4][at], 1]
  return [0, 0]
}

export default function Sheet({ sheet, i, el, line, live, go }) {
  const { key, items, lines } = sheet
  const rows = HAS_ROWS.includes(key)
  const spot = PLACES[key === 'about' ? 'about' : rows ? 'rows' : 'bare']
  const texts = lines.map((l) => l.join(' '))
  const words = lines.flat()
  // later lines step along the slope
  const step = (j, n) => (key === 'about' ? (n === 2 ? [0, 1.3][j] : n === 3 ? [0, 0.5, 0.24][j] : [0, 0.5, 0.2, 0.7][j]) || 0 : [0, n === 2 ? 1 : 0.5, 0.2][j] || 0)

  // a short proof leaves the lines more of an upright sheet
  const longest = Math.max(0, ...items.map((x) => x.blocks.reduce((n, b) => n + b.head.length, 0) + (x.href ? 90 : 0)))
  const spare = !rows || key === 'contact' ? 0 : longest < 10 ? 1 : longest < 110 ? 0.8 : longest < 210 ? 0.4 : 0
  const extra = { d: 0, t: (key === 'work' ? 8 : 17) * spare, p: 10 * spare }

  const deep = {}
  const size = {}
  const room = {}
  for (const tier of ['d', 't', 'p']) {
    const p = key === 'projects' && tier === 't' ? { ...spot.t, xmax: 59 } : spot[tier] // the cogwheel needs the right-hand side
    const broken = tier === 'p' ? words : texts
    const full = (p.low + extra[tier] - p.y) * COS[tier]
    const [h, n] = rowsOf(sheet, tier)
    room[tier] = { h, q: 0, shrink: 1 }
    const label = sheet.label ? { d: 7.6, t: 8.4, p: 4.4 }[tier] : 0
    const under = rows ? h * n + GAP[tier] : label
    const set = (qmax) => cut(broken.map((t, j) => ({ w: em(t), s: tier === 'p' ? 0 : step(j, broken.length) })), tier, { ...p, qmax, ymin: key === 'about' ? -99 : 2, max: { d: 21, t: 23, p: 17 }[tier] })
    // on a phone the slogan first fills the sheet, then draws back to make room for its lines
    size[tier] = set(tier === 'p' && rows ? full : full - under)
    if (tier === 'p' && rows) room[tier].shrink = Math.min(1, (full - under) / (size.p * LEAD * broken.length))
    deep[tier] = size[tier] * LEAD * broken.length * room[tier].shrink
    room[tier].q = deep[tier] + (rows ? GAP[tier] : 0)
  }
  const vars = {
    ...sizes(room.d.q, room.t.q, room.p.q, 'q'),
    ...sizes(room.d.h, room.t.h, room.p.h, 'h'),
    ...sizes(spot.d.x, spot.t.x, spot.p.x, 'x'),
    ...sizes(spot.d.y, spot.t.y, spot.p.y, 'y'),
    ...sizes(size.d, size.t, size.p, 'f'),
    '--shrink': +room.p.shrink.toFixed(3),
    '--rows': +rowsOf(sheet, 'd')[1].toFixed(2),
    '--n': sheet.links ? sheet.links.length : items.length,
  }
  const H = key === 'about' ? 'h1' : 'h2'
  let w = 0
  const pick = (k) => () => go(i, k)

  return (
    <section ref={el} id={sheet.id} className={`${s.sheet} ${s.fit} ${s[key]}`} style={vars} aria-labelledby={`${sheet.id}-t`} data-n={items.length || undefined} data-lines={lines.length}>
      <Scene sheet={sheet} under />
      <div className={s.slope}>
        <H id={`${sheet.id}-t`} className={`${s.slogan} ${s.loud}`} data-long={words.length > 5 || undefined}>
          {lines.map((l, j) => (
            <span key={j} className={s.line} style={{ '--j': j, '--s': step(j, lines.length) }}>
              {l.map((word) => {
                const at = w++
                return (
                  <span key={at} className={s.word} style={{ '--jp': at }}>
                    {word}
                    {/[-‐–]$/.test(word) ? '' : ' '}
                  </span>
                )
              })}
            </span>
          ))}
        </H>
        {key === 'work' && <Strips items={items} line={line} pick={pick} />}
        {key === 'projects' && <Discs items={items} line={line} pick={pick} room={room} />}
        {key === 'skills' && <Rungs items={items} line={line} pick={pick} room={room} />}
        {key === 'education' && <Arrows items={items} line={line} pick={pick} />}
        {key === 'contact' && <Cone links={sheet.links} room={room} />}
        {sheet.parts > 1 && (
          <p className={s.part}>
            Sheet {sheet.part} of {sheet.parts}
          </p>
        )}
      </div>
      <Scene sheet={sheet} />
      {items.length > 0 && (
        <div className={s.proofs}>
          {live && (
            <button type="button" className={s.slab} tabIndex={-1} aria-hidden="true" onClick={pick(0)}>
              <span className={s.loud}>{sheet.cue}</span>
              <i className={s.nib} />
            </button>
          )}
          <Box items={items} line={line} level={key === 'about' ? 'h2' : 'h3'} />
        </div>
      )}
    </section>
  )
}

const row = (k, more) => ({ '--i': k, ...more })

// Work: numbered black strips driven in from the left edge
function Strips({ items, line, pick }) {
  return (
    <ol className={s.strips}>
      {items.map((w, k) => (
        <li key={k} className={s.row} style={row(k)}>
          <button type="button" className={s.strip} aria-pressed={k === line} onClick={pick(k)}>
            <span className={`${s.no} ${s.loud}`}>{w.no}</span>
            <span className={s.who}>
              <span className={`${s.role} ${s.loud}`}>{w.loud}</span>
              {w.small && <span className={s.firm}>{w.small}</span>}
            </span>
            {w.when && <span className={s.when}>{w.when}</span>}
          </button>
        </li>
      ))}
    </ol>
  )
}

// Projects: red circles rolling up the slope, each with its title
function Discs({ items, line, pick, room }) {
  return (
    <ol className={s.discs}>
      {items.map((p, k) => {
        const words = p.loud.split(/\s+/)
        // the title is set as large as its circle allows
        const f = (d) => {
          let best = 0
          for (let n = 1; n <= Math.min(4, words.length); n++) {
            const lines = split(words, n)
            const widest = Math.max(...lines.map(em))
            best = Math.max(best, Math.min((d * 0.86) / Math.hypot(widest, n * 1.02 + 0.5), d * 0.24))
          }
          return Math.max(best, 1.3)
        }
        return (
          <li key={k} className={s.disc} style={row(k, { '--c': k % 2, '--l': k >> 1 })}>
            <button type="button" className={s.round} aria-pressed={k === line} onClick={pick(k)}>
              <span className={`${s.what} ${s.loud} ${s.fit}`} style={sizes(f(room.d.h - 1.4), f(room.t.h - 1.4), f(room.p.h - 0.8), 'f')}>
                {p.loud}
              </span>
              {p.when && <span className={s.year}>{p.when}</span>}
            </button>
          </li>
        )
      })}
    </ol>
  )
}
function split(words, n) {
  // greedy by width: good enough to choose a type size; the browser does the real breaking
  const goal = em(words.join(' ')) / n
  const out = ['']
  for (const w of words) {
    const next = out[out.length - 1] ? `${out[out.length - 1]} ${w}` : w
    if (out.length < n && out[out.length - 1] && em(next) > goal * 1.15) out.push(w)
    else out[out.length - 1] = next
  }
  return out
}

// Skills: words standing on the rungs of a ladder
function Rungs({ items, line, pick, room }) {
  return (
    <ol className={s.rungs}>
      {items.map((g, k) => {
        const long = em(g.words.join(' / '))
        const size = (wide, max) => Math.max(1.9, Math.min(max, wide / long))
        return (
        <li key={k} className={s.row} style={row(k)}>
          <Cut name="pole" className={s.pole} />
          <button type="button" className={s.rung} aria-pressed={k === line} onClick={pick(k)}>
            {g.group && <span className={s.group}>{g.group}</span>}
            <span className={`${s.words} ${s.loud} ${s.fit}`} style={sizes(size(54, 3.7), size(60, 3.9), Math.max(1.3, Math.min((room.p.h - 2.9) / 2.16, 54 / (long * 1.2))), 'f')}>
              {g.words.map((x, j) => (
                <span key={j}>{x} </span>
              ))}
            </span>
          </button>
        </li>
        )
      })}
      <li aria-hidden="true">
        <Cut name="pole" className={s.rail1} />
        <Cut name="pole" className={s.rail2} />
      </li>
    </ol>
  )
}

// Education: an arrow pointing at the school
function Arrows({ items, line, pick }) {
  return (
    <ol className={s.arrows}>
      {items.map((e, k) => {
        const f = (wide, max) => Math.min(max, wide / em(e.loud))
        const n = items.length
        return (
          <li key={k} className={s.row} style={row(k)}>
            <button type="button" className={s.point} aria-pressed={k === line} onClick={pick(k)}>
              <i className={s.arrow} />
              <span className={s.school}>
                <span className={`${s.place} ${s.loud} ${s.fit}`} style={sizes(f(50, [7, 5.6, 4.4][n - 1]), f(48, [7, 5.6, 4.4][n - 1]), f(24.5, [3.4, 3, 2.6][n - 1]), 'f')}>
                  {e.loud}
                </span>
                {(e.small || e.when) && <span className={s.degree}>{[e.small, e.when].filter(Boolean).join(' · ')}</span>}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

// Contact: links shouted down the cone of the megaphone
function Cone({ links, room }) {
  const n = links.length
  // the cone is narrow at the mouth, so the block of links starts where the cone is as deep as the block
  const wide = {}
  const inset = {}
  for (const [t, reach, lip, open] of [['d', 52, 6, 0.364], ['t', 47, 6, 0.364], ['p', 21.4, 4.2, 0.8]]) {
    inset[t] = Math.max(0, ((n / 2) * room[t].h - lip) / open)
    wide[t] = reach - inset[t]
  }
  const longest = Math.max(...links.map((l) => em(l.loud)))
  const f = (t) => Math.min(room[t].h * 0.82, wide[t] / longest)
  return (
    <>
      <i className={s.cone} />
      <i className={`${s.cone} ${s.again}`} />
      <Cut name="megaphone" className={s.megaphone} />
      <ul className={s.calls}>
        {links.map((l, k) => {
          return (
            <li key={k} className={`${s.row} ${s.fit}`} style={row(k, sizes(inset.d, inset.t, inset.p, 'm'))}>
              <a className={`${s.call} ${s.loud} ${s.fit}`} href={l.href} style={sizes(f('d'), f('t'), f('p'), 'f')}>
                <bdi>{l.loud}</bdi>
              </a>
            </li>
          )
        })}
      </ul>
    </>
  )
}

// Everything on a sheet that carries no words but the caption. `under` is printed first, the rest over the type:
// a red shape is printed in both passes, so the black it crosses turns maroon.
function Scene({ sheet, under = false }) {
  const { key, part } = sheet
  const shapes = { about: ['wedge', 'sun'], why: ['sun'], work: ['wedge'], projects: ['wedge'], skills: ['wedge'], education: ['sun'], outside: ['wedge'], contact: [] }[key]
  const bars = { about: ['bar1', 'bar2'], why: ['bar1', 'bar2'], work: ['bar1'], projects: ['plane'], skills: ['bar1'], education: ['bar1', 'bar2'], outside: ['plane'], contact: ['bar1'] }[key]
  const cuts = { about: ['hand', 'cog'], why: ['lamp'], work: ['spanner'], projects: ['cog'], skills: ['spanner'], education: ['book'], outside: ['clock'], contact: [] }[key]
  return (
    <>
      <div className={`${s.slope} ${under ? s.under : s.over}`} aria-hidden={under || !(sheet.caption || sheet.label) || undefined}>
        {under && bars.map((b) => <i key={b} className={`${s.bar} ${s[b]}`} />)}
        {shapes.map((x) => (
          <i key={x} className={`${s.red} ${s[x]}`} />
        ))}
        {!under && sheet.caption && <p className={s.caption}>{sheet.caption}</p>}
        {!under && sheet.label && (
          <p className={`${s.job} ${s.loud} ${s.fit}`} style={sizes(...[['d', 74, 5.6], ['t', 68, 6.4], ['p', 25.5, 3.4]].map(([, wide, max]) => Math.min(max, wide / em(sheet.label))), 'f')}>
            {sheet.label}
          </p>
        )}
        
      </div>
      {!under && cuts.map((c) => <Cut key={c} name={c} className={`${s[c]} ${s[`p${((part - 1) % 3) + 1}`]}`} />)}
    </>
  )
}
