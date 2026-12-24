import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { fold, reach } from './fold'

export const W = 620
export const H = 800
const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

// Below this scale the spread would shrink its text too far, so a single pad reads better.
const LEAST = 0.74
export const bookScale = () => Math.min((window.innerWidth - 124) / (W * 2), (window.innerHeight - 80) / H, 1.35)
// A tablet held upright: the pad lies on the mat with room around it for tabs and pencils.
const PAD_W = 740
const PAD_H = 600
const STILL = '(prefers-reduced-motion: reduce)'

// Runs before first paint, so the page never flashes from one layout to another. If the
// rest of the scripts never arrive, the book falls back to loose sheets after a while.
export const bootScript = `(function(r){if(!r)return;var s=Math.min((innerWidth-124)/${W * 2},(innerHeight-80)/${H},1.35);r.dataset.sk=s>=${LEAST}?'book':'stack';r.toggleAttribute('data-pad',s<${LEAST}&&innerWidth>=${PAD_W}&&innerHeight>=${PAD_H});r.style.setProperty('--sk-s',s);setTimeout(function(){if(!r.dataset.ready){delete r.dataset.sk;delete r.dataset.pad}},9000)})(document.currentScript&&document.currentScript.parentElement)`

export function useBook(root, count, rtl) {
  const track = useRef(null)
  const flap = useRef(null)
  const shadow = useRef(null)
  const api = useRef({})
  const [mode, setMode] = useState('flow')
  const [pad, setPad] = useState(false)
  const [spread, setSpread] = useState(0)
  const [still, setStill] = useState(false)

  useLayout(() => {
    const el = root.current
    const mq = window.matchMedia(STILL)
    const apply = () => {
      const scale = bookScale()
      const m = scale >= LEAST ? 'book' : 'stack'
      const onMat = m === 'stack' && window.innerWidth >= PAD_W && window.innerHeight >= PAD_H
      el.dataset.sk = m
      el.toggleAttribute('data-pad', onMat)
      el.dataset.ready = '1'
      el.style.setProperty('--sk-s', scale)
      setMode(m)
      setPad(onMat)
      setStill(mq.matches)
    }
    apply()
    window.addEventListener('resize', apply)
    mq.addEventListener('change', apply)
    return () => {
      window.removeEventListener('resize', apply)
      mq.removeEventListener('change', apply)
    }
  }, [root])

  // The pages are laid out from estimates. If one still runs over, write it a little smaller.
  useEffect(() => {
    if (mode !== 'book') return
    let dead = false
    const pages = [...track.current.querySelectorAll('[data-fit]')]
    document.fonts.ready.then(() => {
      if (dead) return
      for (const el of pages) {
        for (let k = 1; k > 0.55 && el.offsetHeight > el.parentElement.clientHeight + 1; k -= 0.05) el.style.zoom = k - 0.05
      }
    })
    return () => {
      dead = true
      pages.forEach((el) => (el.style.zoom = ''))
    }
  }, [mode, count])

  // ---- wide screens: an open book, pages fold over as you scroll or pull a corner
  useEffect(() => {
    if (mode !== 'book') return
    const el = track.current
    const holds = [...el.querySelectorAll('[data-hold]')]
    const R = []
    const L = []
    holds.forEach((hold) => {
      const page = hold.firstElementChild
      ;(hold.dataset.side === 'R' ? R : L)[+hold.dataset.i] = { hold, page, shade: page.querySelector('[data-shade]') }
    })
    const wire = el.querySelector('[data-wire]')
    const last = count - 1
    const glide = still ? 'instant' : 'smooth'
    const way = rtl ? -1 : 1 // a book bound on the right is this one seen in a mirror
    const step = () => window.innerHeight * 0.95
    const top = () => el.getBoundingClientRect().top + window.scrollY
    let cur = 0
    let target = 0
    let peek = 0
    let peekTo = 0
    let peekSide = 1
    let drag = null
    let raf = 0
    let prevT = 0
    let idle = 0
    let dir = 1
    let lastY = window.scrollY
    let shown = -1
    let teased = false
    let dead = false

    const read = () => {
      const raw = clamp((window.scrollY - top()) / step(), 0, last)
      if (still) return Math.round(raw)
      const k = Math.floor(raw)
      return k + clamp((raw - k - 0.18) / 0.64)
    }

    const rest = (k) => {
      for (let i = 0; i < count; i++) {
        const r = R[i]
        const l = L[i]
        r.hold.style.zIndex = 100 - i * 2
        r.page.style.clipPath = i < k ? 'polygon(0 0)' : 'none'
        r.hold.style.filter = ''
        l.hold.style.zIndex = i * 2
        l.page.style.clipPath = i > k ? 'polygon(0 0)' : 'none'
        l.page.style.transform = ''
        l.hold.style.filter = ''
        l.shade.style.opacity = 0
      }
      shadow.current.style.opacity = 0
      wire.style.zIndex = ''
    }

    const live = (p) => p && (p.page.dataset.live = '')

    // leaf k (front R[k], back L[k + 1]) with its corner at px, py
    const turn = (k, px, py) => {
      const f = fold(W, H, px, py)
      const front = R[k]
      const back = L[k + 1]
      front.page.style.clipPath = f.keep
      back.hold.style.zIndex = 210
      // the loose corner passes over the wire, the bound edge stays under it
      wire.style.zIndex = px < -W * 0.72 ? '' : 205
      back.hold.style.filter = 'drop-shadow(0 6px 12px rgba(20,24,30,.32))'
      back.page.style.clipPath = f.flap
      back.page.style.transform = f.matrix
      const wide = clamp(f.d / 3, 24, 190)
      back.shade.style.opacity = clamp(f.d / 60) * clamp((W * 2 - f.d) / 160)
      back.shade.style.transform = `${f.shade} scaleX(${wide})`
      const sh = shadow.current
      sh.style.zIndex = 99 - k * 2
      sh.style.opacity = clamp(f.d / 60) * clamp((W * 2 - f.d) / 200)
      sh.firstElementChild.style.transform = `translate(${f.mx}px,${f.my}px) rotate(${f.angle}rad) scaleX(${clamp(f.d / 3.2, 20, 170)})`
      if (f.d > 90) live(R[k + 1])
      if (px < W * 0.45) live(L[k + 1])
    }

    const arcAt = (t) => [W * Math.cos(Math.PI * t), H - Math.sin(Math.PI * t) * W * 0.42]

    let restK = -1
    let turning = false
    const frame = (now) => {
      raf = 0
      const dt = Math.min(0.05, (now - prevT) / 1000 || 0.016)
      prevT = now
      let more = false
      let k
      let P = null
      if (drag) {
        k = drag.k
        const e = 1 - Math.exp(-dt * 20)
        if (drag.end) {
          drag.t = Math.min(1, drag.t + dt / 0.5)
          const q = 1 - Math.pow(1 - drag.t, 3)
          const [ex, ey] = drag.end
          const lift = Math.sin(Math.PI * q) * Math.abs(ex - drag.from[0]) * 0.16
          drag.p = reach(W, H, drag.from[0] + (ex - drag.from[0]) * q, drag.from[1] + (ey - drag.from[1]) * q - lift)
        } else {
          drag.p[0] += (drag.to[0] - drag.p[0]) * e
          drag.p[1] += (drag.to[1] - drag.p[1]) * e
        }
        P = drag.p
        more = true
        if (drag.end && drag.t === 1) {
          const done = drag.end[0] < 0 ? k + 1 : k
          drag = null
          cur = target = done
          P = null
          k = done
          peek = 0
          window.scrollTo({ top: top() + done * step(), behavior: 'instant' })
        }
      } else {
        cur = still ? target : cur + (target - cur) * (1 - Math.exp(-dt * 13))
        if (Math.abs(target - cur) < 0.0015) cur = target
        else more = true
        k = Math.min(Math.floor(cur + 1e-6), last)
        const t = cur - k
        if (t > 0.0005) P = arcAt(t)
        else {
          peek += (peekTo - peek) * (1 - Math.exp(-dt * 12))
          if (Math.abs(peekTo - peek) > 0.004) more = true
          else peek = peekTo
          if (peek > 0.004) {
            if (peekSide > 0 && k < last) P = [W - 74 * peek, H - 50 * peek]
            else if (peekSide < 0 && k > 0) {
              k -= 1
              P = [-W + 74 * peek, H - 50 * peek]
            }
          }
        }
      }
      if (P) {
        if (restK !== k || !turning) rest(k)
        turn(k, P[0], P[1])
        turning = true
        restK = k
      } else {
        if (turning || restK !== k) rest(k)
        turning = false
        restK = k
        live(R[k])
        live(L[k])
      }
      const open = clamp(P ? (P[0] < 0 ? k + 1 : k) : k, 0, last)
      if (open !== shown) {
        shown = open
        setSpread(open)
      }
      if (more) kick()
    }
    const kick = () => {
      if (!raf && !dead) raf = requestAnimationFrame(frame)
    }

    const settle = () => {
      if (drag || still) return
      const raw = clamp((window.scrollY - top()) / step(), 0, last)
      const f = raw - Math.floor(raw)
      if (f < 0.18 || f > 0.82) return
      const to = Math.floor(raw) + (f > (dir > 0 ? 0.36 : 0.64) ? 1 : 0)
      window.scrollTo({ top: top() + to * step(), behavior: glide })
    }
    const onScroll = () => {
      const y = window.scrollY
      if (y !== lastY) dir = y > lastY ? 1 : -1
      lastY = y
      target = drag ? target : read()
      teased = true
      clearTimeout(idle)
      idle = setTimeout(settle, 170)
      kick()
    }
    const go = (i) => {
      if (drag) return
      window.scrollTo({ top: top() + clamp(i, 0, last) * step(), behavior: glide })
    }
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const d = { ArrowRight: way, PageDown: 1, ArrowLeft: -way, PageUp: -1 }[e.key]
      if (!d) return
      e.preventDefault()
      go(Math.round(target) + d)
    }
    // tabbing to something on another page opens the book there
    const onFocus = (e) => {
      const hold = e.target.closest?.('[data-hold]')
      if (hold && +hold.dataset.i !== Math.round(target)) go(+hold.dataset.i)
    }

    const local = (e) => {
      const b = el.querySelector('[data-book]').getBoundingClientRect()
      const s = b.width / (W * 2)
      return [((e.clientX - b.left) / s - W) * way, (e.clientY - b.top) / s]
    }
    api.current = {
      go,
      peek(side, on) {
        if (still) return
        teased = true
        peekSide = side
        peekTo = on ? 1 : 0
        kick()
      },
      grab(side, e) {
        const k = side > 0 ? Math.round(cur) : Math.round(cur) - 1
        if (still || drag || k < 0 || k >= last) return false
        const corner = side > 0 ? [W, H] : [-W, H]
        drag = { k, p: [corner[0] - side * 74 * peek, H - 50 * peek], to: reach(W, H, ...local(e)), side, moved: 0, x: e.clientX, y: e.clientY }
        kick()
        return true
      },
      pull(e) {
        if (!drag || drag.end) return
        drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y))
        drag.vx = e.clientX - (drag.px ?? e.clientX)
        drag.px = e.clientX
        drag.to = reach(W, H, ...local(e))
      },
      drop() {
        if (!drag || drag.end) return
        const click = drag.moved < 6
        const x = drag.p[0] + (drag.vx || 0) * way * 10
        const over = click ? drag.side > 0 : drag.side > 0 ? x < W * 0.35 : x < -W * 0.35
        drag.from = [...drag.p]
        drag.t = 0
        drag.end = over ? [-W, H] : [W, H]
        peekTo = 0
      },
    }

    cur = target = read()
    rest(Math.floor(cur))
    kick()
    // lift the corner once, as a hint
    let hint = setTimeout(() => {
      if (teased || still || last < 1) return
      peekTo = 1
      kick()
      hint = setTimeout(() => {
        if (peekTo && !teased) {
          peekTo = 0
          kick()
        }
      }, 1100)
    }, 3400)

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('keydown', onKey)
    el.addEventListener('focusin', onFocus)
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      clearTimeout(idle)
      clearTimeout(hint)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('keydown', onKey)
      el.removeEventListener('focusin', onFocus)
      api.current = {}
      ;[...R, ...L].forEach(({ hold, page }) => {
        hold.style.zIndex = hold.style.filter = page.style.clipPath = page.style.transform = ''
      })
    }
  }, [mode, count, still, rtl])

  // ---- small screens: a pad bound at the top, each sheet flips up over the wire
  useEffect(() => {
    if (mode !== 'stack') return
    const el = track.current
    const sheets = [...el.querySelectorAll('[data-binder]')].map((hold) => ({ hold, slot: hold.parentElement, page: hold.firstElementChild, faces: hold.querySelectorAll('[data-page]') }))
    const glide = still ? 'instant' : 'smooth'
    const way = rtl ? -1 : 1
    const fl = flap.current
    const paper = fl.firstElementChild
    const shade = paper.querySelector('[data-shade]')
    let raf = 0
    let vh = 1
    let run = 1
    let idle = 0
    let touching = false
    let dir = 1
    let lastY = window.scrollY
    let active = -1
    let shown = -1

    const measure = () => {
      vh = fl.offsetHeight // measured in lvh, so the address bar cannot shift the pages
      const down = fl.offsetTop // on a tablet the pad starts a little way down the mat
      run = vh * 0.6
      let y = el.getBoundingClientRect().top + window.scrollY
      sheets.forEach((s, i) => {
        s.h = s.page.offsetHeight
        s.w = s.page.offsetWidth
        s.hold.style.height = `${s.h + (i ? run : 0)}px`
        s.hold.style.top = `${down + vh - s.h - (i ? run : 0)}px`
        s.slot.style.height = `${s.h + (i ? run : 0) + (i < sheets.length - 1 ? run : 0)}px`
        s.slot.style.marginTop = i ? `${-(vh + run)}px` : ''
        s.slot.style.zIndex = sheets.length - i
        s.from = y + s.h + (i ? run : 0) - vh
        y = s.from
      })
      kick()
    }

    const draw = () => {
      raf = 0
      const y = window.scrollY
      let now = -1
      sheets.forEach((s, i) => {
        const raw = i < sheets.length - 1 ? clamp((y - s.from - 3) / (run - 12)) : 0
        const t = still ? Math.round(raw) : raw
        if (t > 0 && t < 1) now = i
        if (t !== s.t) {
          s.t = t
          if (t === 0) s.page.style.clipPath = 'none'
          else if (t === 1) s.page.style.clipPath = 'polygon(0 0)'
        }
        if (i === 0 || sheets[i - 1].t > 0.12) s.faces.forEach((f) => (f.dataset.live = ''))
      })
      if (now >= 0) {
        const s = sheets[now]
        const t = s.t
        const px = s.w - s.w * 0.62 * Math.sin(Math.PI * Math.pow(t, 0.6))
        const f = fold(s.w, vh, px, vh - t * 2.3 * vh)
        const off = s.h - vh
        // shift the crease from the viewport into the (taller) page
        s.page.style.clipPath = f.keep.replace(/(-?[\d.]+)px (-?[\d.]+)px/g, (_, a, b) => `${a}px ${(+b + off).toFixed(1)}px`)
        paper.style.width = `${s.w}px`
        paper.style.clipPath = f.flap
        paper.style.transform = f.matrix
        shade.style.transform = `${f.shade} scaleX(${clamp(f.d / 3, 20, 170)})`
        fl.style.visibility = 'visible'
      } else if (active >= 0) fl.style.visibility = 'hidden'
      active = now
      const open = sheets.findIndex((s) => s.t < 0.5)
      if (open !== shown) {
        shown = open
        setSpread(open)
      }
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(draw)
    }
    const settle = () => {
      if (touching || active < 0) return
      const s = sheets[active]
      window.scrollTo({ top: s.t > (dir > 0 ? 0.3 : 0.7) ? s.from + run + 1 : s.from, behavior: glide })
    }
    const arm = () => {
      clearTimeout(idle)
      idle = setTimeout(settle, 240)
    }
    const onScroll = () => {
      const y = window.scrollY
      if (y !== lastY) dir = y > lastY ? 1 : -1
      lastY = y
      arm()
      kick()
    }
    const down = () => (touching = true)
    const up = () => {
      touching = false
      arm()
    }
    const start = (i) => (i ? sheets[i - 1].from + run + 1 : 0)
    const go = (i) => window.scrollTo({ top: start(clamp(i, 0, sheets.length - 1)), behavior: glide })
    api.current = { go }
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const d = { ArrowRight: way, ArrowLeft: -way }[e.key]
      if (!d) return
      e.preventDefault()
      go(shown + d)
    }
    const onFocus = (e) => {
      const i = sheets.findIndex((s) => s.hold.contains(e.target))
      if (i < 1) return
      const from = start(i)
      const inPage = e.target.getBoundingClientRect().top - sheets[i].page.getBoundingClientRect().top
      if (window.scrollY < from || window.scrollY > sheets[i].from) window.scrollTo({ top: clamp(from + inPage - vh * 0.4, from, Math.max(from, sheets[i].from)), behavior: glide })
    }

    const ro = new ResizeObserver(measure)
    sheets.forEach((s) => ro.observe(s.page))
    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('keydown', onKey)
    window.addEventListener('touchstart', down, { passive: true })
    window.addEventListener('touchend', up, { passive: true })
    window.addEventListener('touchcancel', up, { passive: true })
    el.addEventListener('focusin', onFocus)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(idle)
      ro.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('touchstart', down)
      window.removeEventListener('touchend', up)
      window.removeEventListener('touchcancel', up)
      el.removeEventListener('focusin', onFocus)
      api.current = {}
      fl.style.visibility = ''
      sheets.forEach(({ hold, slot, page }) => {
        hold.style.height = hold.style.top = slot.style.height = slot.style.marginTop = slot.style.zIndex = page.style.clipPath = ''
      })
    }
  }, [mode, pad, count, still, rtl])

  const go = useCallback((i) => {
    if (api.current.go) api.current.go(i)
    else track.current.querySelector(`[data-i="${i}"]`)?.scrollIntoView()
  }, [])

  return { track, flap, shadow, api, mode, pad, spread, still, go }
}
