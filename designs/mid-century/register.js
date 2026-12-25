// The one thing a visitor does here: bring a picture into register by coming near it.
//   data-host    a part of the page with a picture and, often, a story
//   data-wide    a small part that opens from anywhere inside it, not only from its picture
//   data-card    a small framed picture: its story is a card laid over the page, so only one is open at a time,
//                and without a pointer it waits for a tap
//   data-door    a cabinet door over a story; pressing it is the same as pressing the picture
//   data-pic     the picture in it; it carries --slip (1 apart, 0 aligned) and the lean toward the pointer
// Everything is written straight to the elements, so moving the pointer never renders the page again.
const REACH = 210 // px around a picture in which the plates start to slide
const LETGO = 350 // ms before a story closes behind a pointer that has left

export function register(root) {
  const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
  const touch = window.matchMedia('(hover: none)')
  const hosts = [...root.querySelectorAll('[data-host]')].map((el) => ({
    el,
    pic: el.matches('[data-pic]') ? el : el.querySelector('[data-pic]'),
    press: el.querySelector('[data-press]'),
    wide: 'wide' in el.dataset,
    card: 'card' in el.dataset,
    near: false,
    timer: 0,
  }))
  const of = new Map(hosts.map((h) => [h.el, h]))
  const seen = new Set() // on screen now
  let pointer = null
  let frame = 0

  const finish = (h) => {
    h.el.dataset.seen = ''
    h.pic.style.setProperty('--slip', 0)
  }
  const shut = (h) => {
    clearTimeout(h.timer)
    h.timer = 0
    delete h.el.dataset.held
    delete h.el.dataset.open
    h.press?.setAttribute('aria-pressed', 'false')
  }
  const open = (h) => {
    if (h.card) for (const x of hosts) if (x.card && x !== h) shut(x)
    clearTimeout(h.timer)
    h.timer = 0
    h.el.dataset.open = ''
    finish(h)
  }
  const close = (h) => {
    clearTimeout(h.timer)
    h.timer = 0
    if ('held' in h.el.dataset || h.el.querySelector(':focus-visible')) return
    delete h.el.dataset.open
  }
  const lean = (h, x, y, r) => {
    h.pic.style.setProperty('--lx', `${x.toFixed(1)}px`)
    h.pic.style.setProperty('--ly', `${y.toFixed(1)}px`)
    h.pic.style.setProperty('--lr', `${r.toFixed(2)}deg`)
  }

  // with a pointer: how near is it to each picture on the screen?
  const byPointer = () => {
    for (const h of hosts) {
      if (!seen.has(h.el)) continue
      const b = h.pic.getBoundingClientRect()
      const inX = b.width * 0.12
      const inY = b.height * 0.12
      let gap = Infinity
      if (pointer) {
        const dx = Math.max(b.left + inX - pointer.x, 0, pointer.x - b.right + inX)
        const dy = Math.max(b.top + inY - pointer.y, 0, pointer.y - b.bottom + inY)
        gap = Math.sqrt(dx * dx + dy * dy)
      }
      const t = Math.max(0, 1 - gap / REACH)
      const near = t * t * (3 - 2 * t)
      if (!('seen' in h.el.dataset)) {
        h.pic.style.setProperty('--slip', (1 - near).toFixed(3))
        if (gap < 24) finish(h)
      }
      if (near > 0 && !quiet.matches) {
        const cx = (pointer.x - (b.left + b.width / 2)) / (b.width / 2 + REACH)
        const cy = (pointer.y - (b.top + b.height / 2)) / (b.height / 2 + REACH)
        lean(h, cx * 16 * near, cy * 12 * near, cx * 7 * near)
        h.near = true
      } else if (h.near) {
        lean(h, 0, 0, 0)
        h.near = false
      }
      // the story opens at the picture and stays while the pointer is anywhere in its part
      const r = h.el.getBoundingClientRect()
      const inside = pointer && pointer.x >= r.left && pointer.x <= r.right && pointer.y >= r.top && pointer.y <= r.bottom
      if (gap < 24 || (h.wide && inside)) open(h)
      else if ('open' in h.el.dataset) {
        if (inside) {
          clearTimeout(h.timer)
          h.timer = 0
        } else if (!h.timer) h.timer = setTimeout(() => close(h), LETGO)
      }
    }
  }

  // without one: whatever crosses the middle of the screen, or lies nearest to it
  const byMiddle = () => {
    const middle = window.innerHeight / 2
    let best = Infinity
    const list = []
    for (const h of hosts) {
      if (!seen.has(h.el)) continue
      const r = h.el.getBoundingClientRect()
      const gap = Math.max(r.top - middle, middle - r.bottom, 0)
      list.push([h, gap])
      best = Math.min(best, gap)
    }
    for (const [h, gap] of list) {
      const on = gap <= best + 1
      if (on === h.near) continue
      h.near = on
      if (on && h.card) finish(h)
      else if (on) open(h)
      if (!quiet.matches) lean(h, 0, on ? -4 : 0, on ? (hosts.indexOf(h) % 2 ? 2.5 : -2.5) : 0)
    }
  }

  const look = () => {
    frame = 0
    if (touch.matches) byMiddle()
    else byPointer()
  }
  const ask = () => {
    if (!frame) frame = requestAnimationFrame(look)
  }

  const move = (e) => {
    if (e.pointerType === 'touch') return
    pointer = { x: e.clientX, y: e.clientY }
    ask()
  }
  const leave = () => {
    pointer = null
    ask()
  }
  const into = (e) => {
    const h = of.get(e.target.closest?.('[data-host]'))
    // a click with a mouse also gives focus; the pointer already decides then
    if (h && e.target.matches(':focus-visible')) open(h)
  }
  const outOf = (e) => {
    const h = of.get(e.target.closest?.('[data-host]'))
    if (h && !h.el.contains(e.relatedTarget) && !touch.matches) setTimeout(() => close(h), 0)
  }
  const hold = (h, on) => {
    if (on) {
      h.el.dataset.held = ''
      open(h)
    } else delete h.el.dataset.held
    h.press?.setAttribute('aria-pressed', String(on))
  }
  const click = (e) => {
    const at = e.target.closest?.('[data-press], [data-door]')
    const h = at && of.get(at.closest('[data-host]'))
    if (!h) return
    if (h.card && 'held' in h.el.dataset) shut(h)
    else hold(h, !('held' in h.el.dataset))
  }
  const key = (e) => {
    if (e.key !== 'Escape') return
    // everything lets go, wherever the pointer or the focus is; coming near opens a story again
    for (const h of hosts) if ('open' in h.el.dataset) shut(h)
  }

  // what is off the screen rests: nothing drifts there, and its story closes unless it is held
  const watch = new IntersectionObserver((list) => {
    for (const x of list) {
      const h = of.get(x.target)
      if (x.isIntersecting) {
        seen.add(x.target)
        delete x.target.dataset.away
      } else {
        seen.delete(x.target)
        x.target.dataset.away = ''
        h.near = false
        close(h)
      }
    }
    ask()
  })

  root.dataset.live = ''
  for (const h of hosts) {
    h.press?.setAttribute('aria-pressed', 'false')
    watch.observe(h.el)
  }
  const passive = { passive: true }
  window.addEventListener('pointermove', move, passive)
  document.documentElement.addEventListener('pointerleave', leave)
  window.addEventListener('scroll', ask, passive)
  window.addEventListener('resize', ask)
  window.addEventListener('keydown', key)
  root.addEventListener('focusin', into)
  root.addEventListener('focusout', outOf)
  root.addEventListener('click', click)
  touch.addEventListener('change', ask)

  return () => {
    cancelAnimationFrame(frame)
    for (const h of hosts) clearTimeout(h.timer)
    watch.disconnect()
    window.removeEventListener('pointermove', move)
    document.documentElement.removeEventListener('pointerleave', leave)
    window.removeEventListener('scroll', ask)
    window.removeEventListener('resize', ask)
    window.removeEventListener('keydown', key)
    root.removeEventListener('focusin', into)
    root.removeEventListener('focusout', outOf)
    root.removeEventListener('click', click)
    touch.removeEventListener('change', ask)
    delete root.dataset.live
  }
}
