import { memo, useEffect, useMemo, useRef } from 'react'
import { layers, legs, svgStitches, workingOrder } from './thread'
import s from './cross-stitch.module.css'

const LATE = 3 // the last letters, stitched as the page opens

const glyphId = (k, c) => `xs-${k}-${[...c].map((x) => x.codePointAt(0)).join('-')}`
const flat = (letters) => letters.flatMap((l) => l.px.map(([x, y, c]) => [x + l.x, y + l.y, c]))

// The needle, left in the cloth with the thread still in it. Measured in crosses. Its middle is under the
// linen, so it is drawn in two pieces. `beside`: to the right of the last letter. Otherwise beneath it.
const NEEDLES = {
  beside: { w: 21, h: 19, eye: [17, 12.2], tip: [4.2, 2.2], thread: 'M0 13.4C3 18.6 14 20.4 16.6 12.4' },
  beneath: { w: 26, h: 10, eye: [20, 6.9], tip: [3.4, 4.3], thread: 'M24.4 0C26.6 4.4 25.4 9.6 20.3 7.1' },
}
function Needle({ kind, red }) {
  const n = NEEDLES[kind]
  const at = (t) => [n.eye[0] + (n.tip[0] - n.eye[0]) * t, n.eye[1] + (n.tip[1] - n.eye[1]) * t].map((v) => v.toFixed(2)).join(' ')
  const shaft = `M${at(0)}L${at(0.4)}`
  const point = `M${at(0.62)}L${at(1)}`
  const angle = (Math.atan2(n.eye[1] - n.tip[1], n.eye[0] - n.tip[0]) * 180) / Math.PI
  const l = layers(red)
  return (
    <svg className={s.needle} viewBox={`0 0 ${n.w} ${n.h}`} style={{ '--w': n.w, '--h': n.h }} fill="none" strokeLinecap="round">
      <g stroke="rgba(58,44,34,.28)" transform="translate(.25 .45)">
        <path d={n.thread} strokeWidth=".4" />
        <path d={shaft} strokeWidth=".62" />
        <path d={point} strokeWidth=".4" />
      </g>
      <path d={shaft} stroke="#6f737c" strokeWidth=".74" />
      <path d={shaft} stroke="#b9bdc6" strokeWidth=".5" />
      <path d={shaft} stroke="#fff" strokeWidth=".14" transform="translate(-.04 -.12)" />
      <path d={point} stroke="#6f737c" strokeWidth=".5" />
      <path d={point} stroke="#c6cad2" strokeWidth=".3" />
      <ellipse rx=".62" ry=".17" fill="#4a3c33" transform={`translate(${at(0.05)}) rotate(${angle.toFixed(1)})`} />
      <g fill="rgba(58,44,34,.5)">
        <circle r=".36" transform={`translate(${at(0.41)})`} />
        <circle r=".3" transform={`translate(${at(0.61)})`} />
      </g>
      <path d={n.thread} stroke={l.top[0][0]} strokeWidth=".44" />
      <path d={n.thread} stroke={red} strokeWidth=".32" />
      <path d={n.thread} stroke={l.sheen} strokeWidth=".09" transform="translate(-.03 -.07)" />
    </svg>
  )
}

function Setting({ set, size, room, colours }) {
  const { letters, w, h, k, m } = set
  const late = letters.slice(-LATE)
  const last = letters[letters.length - 1]
  const chart = useMemo(() => {
    const l = legs(flat(late))
    return l.first + l.top
  }, [set]) // eslint-disable-line react-hooks/exhaustive-deps
  const l = layers(colours.R)
  const id = `xs-${size}`
  const one = (x) => <use key={`${x.x}-${x.y}`} href={`#${glyphId(k, x.c)}`} x={x.x} y={x.y} />
  const beside = (room - w * m) / 2 >= 21
  return (
    <span className={`${s.setting} ${s[size]}`} style={{ '--w': w * m, '--h': h * m }} data-name={size}>
      <svg viewBox={`0 0 ${w} ${h}`} fill="none" strokeLinecap="round" overflow="visible">
        {letters.slice(0, -LATE).map(one)}
        <path d={chart} stroke="rgba(70,62,58,.42)" strokeWidth=".14" />
        <g className={s.late}>{late.map(one)}</g>
        <defs>
          <path id={`${id}-first`} data-leg="0" />
          <path id={`${id}-top`} data-leg="1" />
        </defs>
        <g data-live="">
          {l.first.map(([c, sw]) => <use key={c} href={`#${id}-first`} stroke={c} strokeWidth={sw} />)}
          {l.top.map(([c, sw]) => <use key={c} href={`#${id}-top`} stroke={c} strokeWidth={sw} />)}
          <use href={`#${id}-top`} stroke={l.sheen} strokeWidth=".1" transform="translate(.05 -.05)" />
        </g>
      </svg>
      <span
        className={`${s.parked} ${s.late}`}
        style={{ '--x': (last.x + last.w) * m - (beside ? 0.4 : NEEDLES.beneath.w - 1.4), '--y': (last.y + 7 * k) * m - (beside ? 13.6 : 0.4) }}
      >
        <Needle kind={beside ? 'beside' : 'beneath'} red={colours.R} />
      </span>
    </span>
  )
}

// The name in red capitals, once for each width of the linen (the style sheet shows one of them).
// It is complete in the page as it arrives. With scripts and motion allowed, the last letters start as a
// chart and are stitched; then the needle is there. Nothing after that moves by itself.
function NameBand({ name, names, colours }) {
  const root = useRef(null)
  const alphabet = useMemo(() => {
    if (!names) return ''
    const seen = {}
    for (const set of Object.values(names)) for (const l of set.letters) seen[glyphId(set.k, l.c)] ||= l.px
    return Object.entries(seen).map(([id, px], i) => `<g id="${id}">${svgStitches(px, colours, `n${i}`)}</g>`).join('')
  }, [names, colours])

  useEffect(() => {
    if (!names) return
    const el = root.current
    const finish = () => {
      el.dataset.done = 'yes'
      el.querySelectorAll('[data-leg]').forEach((p) => p.removeAttribute('d'))
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return finish()
    delete el.dataset.done
    const runs = [...el.querySelectorAll('[data-name]')].map((box) => {
      const steps = names[box.dataset.name].letters.slice(-LATE).flatMap((l) => workingOrder(flat([l])))
      return { box, steps, done: 0, d: ['', ''], paths: [0, 1].map((n) => box.querySelector(`[data-leg="${n}"]`)) }
    })
    let start = 0
    let raf = requestAnimationFrame(function tick(now) {
      start ||= now + 350
      const t = Math.min(1, Math.max(0, (now - start) / 2300))
      for (const r of runs) {
        if (!r.box.offsetParent) continue
        const to = Math.floor(t * r.steps.length)
        if (to === r.done) continue
        const fresh = r.steps.slice(r.done, to)
        r.done = to
        r.paths.forEach((p, leg) => {
          r.d[leg] += legs(fresh.filter((x) => x[3] === leg))[leg ? 'top' : 'first']
          p.setAttribute('d', r.d[leg])
        })
      }
      if (t < 1) raf = requestAnimationFrame(tick)
      else finish()
    })
    return () => cancelAnimationFrame(raf)
  }, [names])

  if (!names)
    return (
      <h1 className={s.label}>
        <span dir="auto">{name}</span>
      </h1>
    )
  return (
    <h1 className={s.name} ref={root}>
      <span className={s.sr}>{name}</span>
      <span aria-hidden="true">
        <svg width="0" height="0" className={s.sr} dangerouslySetInnerHTML={{ __html: alphabet }} />
        <Setting set={names.wide} size="wide" room={187} colours={colours} />
        <Setting set={names.middle} size="middle" room={91} colours={colours} />
        <Setting set={names.narrow} size="narrow" room={58} colours={colours} />
      </span>
    </h1>
  )
}
export default memo(NameBand)
