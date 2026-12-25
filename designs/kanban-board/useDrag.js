import { useEffect, useRef } from 'react'

const START = 5 // pixels the pointer travels before a press becomes a drag
const EDGE = 48 // how near an edge a held card makes the column scroll

const visible = (el) => el.offsetParent !== null
const away = (r, x, y) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom))

// Where a card would land if it were let go at this point: the nearest slot of the nearest column.
function slotAt(root, id, x, y) {
  const trays = root.querySelector('[data-trays]').getBoundingClientRect()
  let best = null
  for (const col of root.querySelectorAll('[data-col]')) {
    const r = col.getBoundingClientRect()
    const own = col.closest('[data-trays]')
    const box = own ? { left: Math.max(r.left, trays.left), right: Math.min(r.right, trays.right), top: r.top, bottom: r.bottom } : r
    if (box.right - box.left < 40) continue // scrolled out of sight
    const d = away(box, x, y)
    if (!best || d < best.d) best = { d, col }
  }
  if (!best) return null
  const list = best.col.querySelector('ol')
  const items = list ? [...list.querySelectorAll('[data-card]')].filter((el) => el.dataset.card !== id && visible(el)) : []
  const row = list && getComputedStyle(list).flexDirection === 'row'
  const rtl = getComputedStyle(root).direction === 'rtl'
  let index = items.filter((el) => {
    const r = el.getBoundingClientRect()
    if (!row) return (r.top + r.bottom) / 2 < y
    const mid = (r.left + r.right) / 2
    return rtl ? mid > x : mid < x
  }).length
  // nothing goes above the pinned card
  if (index === 0 && best.col.dataset.col !== 'picks' && items[0]?.dataset.card === 'about') index = 1
  const mark = items[index] ? { id: items[index].dataset.card, side: 'before' } : items.length ? { id: items[items.length - 1].dataset.card, side: 'after' } : null
  return { col: best.col.dataset.col, index, mark }
}

// Picks a card up with the pointer. A copy of the card follows the pointer, the board only
// changes when it is let go. Mouse: from anywhere on the card. Touch and pen: from the grip.
export default function useDrag({ root, ghostClass, onTarget, onDrop }) {
  const live = useRef(null)
  const swallow = useRef(0)
  const calls = useRef({})
  useEffect(() => {
    calls.current = { onTarget, onDrop }
  })
  useEffect(() => () => live.current?.stop(), [])

  const press = (e, id) => {
    if (e.button !== 0 || live.current) return
    const grip = e.target.closest('[data-grip]')
    if (e.pointerType !== 'mouse' && !grip) return
    if (!grip && e.target.closest('a, button, [data-text]')) return
    const slot = e.currentTarget
    const card = slot.firstElementChild
    const from = { x: e.clientX, y: e.clientY }
    const at = { ...from }
    let ghost = null
    let slotNow = null
    let frame = 0
    let last = ''

    const aim = () => {
      slotNow = slotAt(root.current, id, at.x, at.y)
      const key = JSON.stringify(slotNow)
      if (key !== last) {
        last = key
        calls.current.onTarget({ id, ...slotNow })
      }
    }
    const tick = () => {
      frame = requestAnimationFrame(tick)
      const col = slotNow && root.current.querySelector(`[data-col="${slotNow.col}"] [data-scroll]`)
      let moved = false
      if (col) {
        const r = col.getBoundingClientRect()
        const before = col.scrollTop
        if (at.y < r.top + EDGE) col.scrollTop -= 9
        else if (at.y > r.bottom - EDGE) col.scrollTop += 9
        moved = col.scrollTop !== before
      }
      const trays = root.current.querySelector('[data-trays]')
      const t = trays.getBoundingClientRect()
      if (at.y > t.top && at.y < t.bottom) {
        const before = trays.scrollLeft
        if (at.x < t.left + EDGE) trays.scrollLeft -= 9
        else if (at.x > t.right - EDGE && at.x < t.right) trays.scrollLeft += 9
        moved = moved || trays.scrollLeft !== before
      }
      if (moved) aim()
    }
    const begin = () => {
      const r = card.getBoundingClientRect()
      ghost = card.cloneNode(true)
      ghost.classList.add(ghostClass)
      ghost.setAttribute('aria-hidden', 'true')
      ghost.inert = true
      Object.assign(ghost.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` })
      root.current.appendChild(ghost)
      root.current.dataset.dragging = ''
      frame = requestAnimationFrame(tick)
    }
    const move = (ev) => {
      if (ev.pointerId !== e.pointerId) return
      at.x = ev.clientX
      at.y = ev.clientY
      if (!ghost) {
        if (Math.hypot(at.x - from.x, at.y - from.y) < START) return
        begin()
      }
      ev.preventDefault()
      ghost.style.transform = `translate(${at.x - from.x}px, ${at.y - from.y}px)`
      aim()
    }
    const stop = () => {
      cancelAnimationFrame(frame)
      ghost?.remove()
      if (root.current) delete root.current.dataset.dragging
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', key, true)
      live.current = null
    }
    const end = (drop) => {
      const held = Boolean(ghost)
      const to = slotNow
      stop()
      if (!held) return
      swallow.current = performance.now()
      calls.current.onTarget(null)
      if (drop && to) calls.current.onDrop(id, to.col, to.index)
    }
    const up = (ev) => ev.pointerId === e.pointerId && end(true)
    const cancel = (ev) => ev.pointerId === e.pointerId && end(false)
    const key = (ev) => {
      if (ev.key !== 'Escape' || !ghost) return
      ev.preventDefault()
      ev.stopPropagation()
      end(false)
    }
    window.addEventListener('pointermove', move, { passive: false })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', key, true)
    live.current = { stop }
  }

  // letting go of a card also counts as a click on it; this tells the two apart
  const dropped = () => performance.now() - swallow.current < 60
  return { press, dropped }
}
