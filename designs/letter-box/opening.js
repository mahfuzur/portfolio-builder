// The one movement of this design: the knife along the top edge, the letter out of the slit, the unfolding.
import gsap from 'gsap'
import s from './letterbox.module.css'

const LENGTH = 300 // of the knife, see Pieces.jsx

// Three panels that each show a third of the same sheet, so one letter of any length can be folded.
function fold(sheet, hold) {
  const w = sheet.offsetWidth
  const h = sheet.offsetHeight
  const third = h / 3
  const el = document.createElement('div')
  el.className = s.folding
  el.setAttribute('aria-hidden', 'true')
  el.inert = true
  Object.assign(el.style, { left: `${sheet.offsetLeft}px`, top: `${sheet.offsetTop}px`, width: `${w}px`, height: `${third}px` })
  const panels = [0, 1, 2].map((i) => {
    const panel = document.createElement('div')
    const face = document.createElement('div')
    const back = document.createElement('div')
    const shade = document.createElement('div')
    const copy = sheet.cloneNode(true)
    panel.className = s.panel
    face.className = s.panelFace
    back.className = s.panelBack
    back.dataset.kind = sheet.dataset.kind
    shade.className = s.panelShade
    Object.assign(panel.style, { top: `${(i - 1) * third}px`, height: `${third + 0.5}px`, transformOrigin: i === 0 ? '50% 100%' : '50% 0%' })
    Object.assign(copy.style, { position: 'absolute', left: 0, top: `${-i * third}px`, width: `${w}px`, height: `${h}px`, margin: 0, visibility: 'visible' })
    face.append(copy, shade)
    panel.append(face, back)
    return { panel, shade }
  })
  // the middle panel lies under the bottom one, and the top one is folded over both
  el.append(panels[1].panel, panels[2].panel, panels[0].panel)
  hold.append(el)
  return { el, third, top: panels[0], mid: panels[1], bottom: panels[2] }
}

function flight({ knife, rest, stage, strip, rtl }) {
  const at = stage.getBoundingClientRect()
  const row = strip.getBoundingClientRect()
  const y = row.top - at.top + 5
  const a = (rtl ? row.right : row.left) - at.left
  const b = (rtl ? row.left : row.right) - at.left
  const way = rtl ? -1 : 1
  const lie = rest?.getBoundingClientRect()
  let from = null
  if (lie?.width && lie.bottom > 0 && lie.top < window.innerHeight) {
    const pose = getComputedStyle(rest)
    const deg = parseFloat(pose.getPropertyValue('--angle')) || 0
    const size = parseFloat(pose.getPropertyValue('--size')) || 1
    const rad = (deg * Math.PI) / 180
    const cx = lie.left + lie.width / 2 - at.left
    const cy = lie.top + lie.height / 2 - at.top
    from = { x: cx + (Math.cos(rad) * LENGTH * size) / 2, y: cy + (Math.sin(rad) * LENGTH * size) / 2, rotation: rtl ? deg + 180 : deg, scaleX: way * size, scaleY: size }
  }
  return { y, a, b, way, from }
}

// Builds the whole movement as one timeline. `cut` adds the knife; `k` slows everything down.
export function openTimeline({ strip, hold, stage, knife, rest, rtl, cut, k = 1, scroll, onDone }) {
  strip.style.transition = 'none' // a row under the pointer is lifted a little; measure it lying flat
  const all = [...hold.querySelectorAll('[data-sheet]')]
  const [sheet, ...more] = all
  const circular = sheet.dataset.kind === 'circular'
  const full = hold.offsetHeight
  const f = fold(sheet, hold)
  const h = f.third
  const around = Math.max(0, sheet.offsetTop) + 24
  const stripH = strip.offsetHeight
  const q = (name) => strip.querySelector(`[data-${name}]`)
  const undo = []
  const style = (el, css, clear = 'all') => {
    undo.push(() => gsap.set(el, { clearProps: clear }))
    gsap.set(el, css)
  }
  let done = false
  const clean = () => {
    if (done) return
    done = true
    stop()
    f.el.remove()
    undo.forEach((u) => u())
    gsap.set(knife, { autoAlpha: 0 })
    if (rest) gsap.set(rest, { clearProps: 'opacity' })
  }

  // the page follows the letter down, unless the visitor scrolls themselves
  let follow = Boolean(scroll)
  const stop = () => {
    follow = false
    for (const t of ['wheel', 'touchstart', 'keydown']) window.removeEventListener(t, stop)
  }
  if (follow) for (const t of ['wheel', 'touchstart', 'keydown']) window.addEventListener(t, stop, { passive: true })

  for (const el of all) style(el, { visibility: 'hidden' })
  const { paddingTop, paddingBottom } = getComputedStyle(strip)
  style(strip, { paddingTop: 0, paddingBottom: 0 }, 'transition,paddingTop,paddingBottom')
  style(hold, { height: 0, paddingTop: 0, paddingBottom: 0 })
  const row = hold.closest('tr')
  style(row, { zIndex: 5 }, 'zIndex')

  const out = -stripH + 7 // where the slit is, seen from the top of the letter
  const clip = (v) => `inset(-900px -300px ${v}px -300px)`
  gsap.set(f.el, { y: circular ? -stripH : out, clipPath: clip(circular ? -900 : h) })
  gsap.set(f.top.panel, { rotateX: -179.2 })
  gsap.set(f.bottom.panel, { rotateX: 179.6 })
  gsap.set([f.top.shade, f.bottom.shade], { opacity: 0.5 })
  gsap.set(f.mid.shade, { opacity: 0.16 })

  const tl = gsap.timeline({
    onComplete: () => {
      clean()
      onDone?.()
    },
    onReverseComplete: () => {
      clean()
      onDone?.()
    },
  })

  if (cut) {
    const { y, a, b, way, from } = flight({ knife, rest, stage, strip, rtl })
    const edge = q('edge')
    const sliver = q('sliver')
    const lining = q('lining')
    const c = { v: 0 }
    const show = () => {
      // edge: what the knife has not reached yet. sliver: what it has cut loose.
      edge.style.clipPath = rtl ? `inset(-4px ${c.v}% -4px -4px)` : `inset(-4px -4px -4px ${c.v}%)`
      sliver.style.clipPath = rtl ? `inset(-30px -4px -4px ${100 - c.v}%)` : `inset(-30px ${100 - c.v}% -4px -4px)`
    }
    style(edge, { display: 'block' })
    style(sliver, { display: 'block' })
    style(lining, { y: 9 })
    show()
    const tilt = way * 7
    const start = from || { x: a - way * 40, y: y - 26, rotation: tilt * 2, scaleX: way, scaleY: 1 }
    tl.set(knife, { ...start, x: start.x - LENGTH, y: start.y - 15, transformOrigin: '100% 50%', autoAlpha: from ? 1 : 0 })
    if (from) tl.set(rest, { opacity: 0 }, '<')
    tl.to(knife, { x: a - LENGTH, y: y - 15, rotation: tilt, scaleX: way, scaleY: 1, autoAlpha: 1, duration: (from ? 0.46 : 0.2) * k, ease: 'power2.inOut' })
    tl.addLabel('cut')
    tl.to(knife, { x: b - LENGTH, duration: 0.42 * k, ease: 'power1.inOut' }, 'cut')
    tl.to(c, { v: 100, duration: 0.42 * k, ease: 'power1.inOut', onUpdate: show }, 'cut')
    tl.addLabel('slit')
    // the cut edge lifts and is gone
    tl.to(sliver, { y: -13, rotation: way * -0.9, duration: 0.2 * k, ease: 'power1.out' }, 'slit-=0.05')
    tl.to(sliver, { opacity: 0, y: -22, duration: 0.16 * k }, '>')
    tl.to(lining, { y: 0, duration: 0.2 * k, ease: 'power2.out' }, 'slit')
    // the knife goes back where it was lying
    tl.to(knife, from ? { ...from, x: from.x - LENGTH, y: from.y - 15, duration: 0.55 * k, ease: 'power2.inOut' } : { x: b + way * 60 - LENGTH, autoAlpha: 0, duration: 0.25 * k }, 'slit')
    if (from) tl.set(rest, { opacity: 1 }).set(knife, { autoAlpha: 0 }, '<')
    tl.addLabel('out', `slit+=${0.1 * k}`)
  } else tl.addLabel('out', 0)

  tl.to(strip, { paddingTop, paddingBottom, duration: 0.2 * k, ease: 'power1.out' }, 0)

  // out of the slit, and down in front of the envelope
  if (!circular) {
    tl.to(f.el, { y: out - h, clipPath: clip(0), duration: 0.3 * k, ease: 'none' }, 'out')
    tl.set(f.el, { clipPath: 'none' })
    tl.addLabel('down')
  } else {
    gsap.set(f.el, { clipPath: 'none', opacity: 0 })
    tl.to(f.el, { opacity: 1, duration: 0.1 * k }, 'out').addLabel('down', 'out')
  }
  tl.to(f.el, { y: 0, duration: 0.3 * k, ease: 'power2.inOut' }, 'down')
  tl.to(hold, { height: h + around, duration: 0.3 * k, ease: 'power2.inOut' }, 'down')

  // top panel up, then bottom panel down, each about its crease
  const turn = 0.3 * k
  tl.addLabel('top', `down+=${0.27 * k}`)
  tl.to(f.top.panel, { rotateX: 0, duration: turn, ease: 'power2.out' }, 'top')
  tl.to(f.top.shade, { opacity: 0, duration: turn }, 'top')
  tl.to(f.el, { y: h, duration: turn, ease: 'power2.out' }, 'top')
  tl.to(hold, { height: 2 * h + around, duration: turn, ease: 'power2.out' }, 'top')
  tl.addLabel('bottom', `top+=${turn * 0.85}`)
  tl.to(f.bottom.panel, { rotateX: 0, duration: turn, ease: 'power2.out' }, 'bottom')
  tl.to([f.bottom.shade, f.mid.shade], { opacity: 0, duration: turn }, 'bottom')
  tl.to(hold, { height: full, duration: turn, ease: 'power2.out' }, 'bottom+=0.02')
  more.forEach((el, i) => tl.fromTo(el, { visibility: 'hidden', y: -46, opacity: 0 }, { visibility: 'visible', y: 0, opacity: 1, duration: 0.24 * k, ease: 'power2.out', immediateRender: false }, `bottom+=${(0.18 + i * 0.1) * k}`))

  if (scroll) {
    const box = strip.getBoundingClientRect()
    const over = Math.min(box.top - 20, box.bottom + full + 20 - window.innerHeight)
    if (over > 0) {
      const y0 = window.scrollY
      const p = { v: 0 }
      tl.to(p, { v: 1, duration: 0.6 * k, ease: 'power1.inOut', onUpdate: () => follow && window.scrollTo(0, y0 + over * p.v) }, 'top')
    }
  }
  tl.clean = clean
  return tl
}
