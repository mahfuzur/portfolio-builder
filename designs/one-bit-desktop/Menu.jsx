// The menu bar. Press and drag to an item and let go, click twice, or use the keys.
import { useEffect, useRef, useState } from 'react'
import s from './menu.module.css'

export default function Menu({ menus, right, blink }) {
  const [open, setOpen] = useState(-1)
  const [flash, setFlash] = useState('')
  const bar = useRef(null)
  const pressed = useRef(false)
  const timer = useRef(0)
  const back = useRef(null)
  const taken = useRef(false) // a mouse press already dealt with, so its click is not a second one

  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    if (open < 0) return
    const away = (e) => !bar.current.contains(e.target) && setOpen(-1)
    const up = () => {
      pressed.current = false
    }
    window.addEventListener('pointerdown', away)
    window.addEventListener('pointerup', up)
    return () => {
      window.removeEventListener('pointerdown', away)
      window.removeEventListener('pointerup', up)
    }
  }, [open])

  const heads = () => [...bar.current.querySelectorAll('[data-head]')]
  const items = () => [...bar.current.querySelectorAll('[data-item]:not([aria-disabled="true"])')]
  const show = (i, focus) => {
    if (open < 0) back.current = document.activeElement
    setOpen(i)
    if (focus) requestAnimationFrame(() => (focus === 'last' ? items().at(-1) : items()[0])?.focus())
  }

  const choose = (item, key) => {
    if (item.off || flash) return
    const run = () => {
      setFlash('')
      setOpen(-1)
      const to = back.current
      // the item may move focus itself; if not, it goes back to where it was
      if (to?.isConnected && to !== document.body) to.focus({ preventScroll: true })
      else heads()[open]?.focus()
      item.run()
    }
    if (!blink) return run()
    setFlash(key)
    timer.current = setTimeout(run, 160)
  }

  const onKey = (e) => {
    const h = heads()
    const at = h.indexOf(document.activeElement)
    const go = (d) => {
      const rtl = getComputedStyle(bar.current).direction === 'rtl'
      const from = open >= 0 ? open : at
      const i = (from + (rtl ? -d : d) + h.length) % h.length
      h[i].focus()
      if (open >= 0) show(i, 'first')
    }
    const list = items()
    const on = list.indexOf(document.activeElement)
    if (e.key === 'ArrowRight') go(1)
    else if (e.key === 'ArrowLeft') go(-1)
    else if (e.key === 'ArrowDown') {
      if (on < 0) show(Math.max(0, at), 'first')
      else list[(on + 1) % list.length].focus()
    } else if (e.key === 'ArrowUp') {
      if (on < 0) show(Math.max(0, at), 'last')
      else list[(on + list.length - 1) % list.length].focus()
    } else if (e.key === 'Home' && on >= 0) list[0].focus()
    else if (e.key === 'End' && on >= 0) list.at(-1).focus()
    else if (e.key === 'Escape' && open >= 0) {
      const i = open
      setOpen(-1)
      h[i].focus()
    } else if (e.key === 'Tab') return setOpen(-1)
    else if (/^\p{L}$/u.test(e.key) && on >= 0) {
      const next = [...list.slice(on + 1), ...list.slice(0, on + 1)].find((x) => x.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase()))
      next?.focus()
    } else return
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <div className={s.bar} ref={bar} onKeyDown={onKey}>
      <ul role="menubar" aria-label="Menu" className={s.heads}>
        {menus.map((m, i) => (
          <li key={m.label} role="none">
            <button
              type="button"
              role="menuitem"
              data-head=""
              aria-haspopup="menu"
              aria-expanded={open === i}
              aria-label={m.say}
              tabIndex={i === 0 ? 0 : -1}
              className={m.mark ? `${s.head} ${s.mark}` : s.head}
              onPointerDown={(e) => {
                if (e.button) return
                if (e.pointerType === 'mouse') {
                  taken.current = true
                  pressed.current = true
                  if (open === i) setOpen(-1)
                  else show(i)
                }
              }}
              // touch and keyboard come through as a click of their own
              onClick={(e) => {
                const mouse = taken.current && e.detail > 0
                taken.current = false
                if (mouse) return
                if (open === i) setOpen(-1)
                else show(i, e.detail === 0 && 'first')
              }}
              onPointerEnter={(e) => e.pointerType === 'mouse' && open >= 0 && open !== i && setOpen(i)}
            >
              <span>{m.label}</span>
            </button>
            {open === i && (
              <ul role="menu" aria-label={m.say || m.label} className={s.menu}>
                {m.items.filter(Boolean).map((item, j) =>
                  item === '-' ? (
                    <li key={j} role="separator" className={s.rule} />
                  ) : (
                    <li key={j} role="none">
                      <button
                        type="button"
                        data-item=""
                        role={item.on === undefined ? 'menuitem' : 'menuitemradio'}
                        aria-checked={item.on}
                        aria-disabled={item.off ? 'true' : undefined}
                        tabIndex={-1}
                        className={s.item}
                        data-flash={flash === `${i}/${j}` ? '' : undefined}
                        onPointerEnter={(e) => e.pointerType === 'mouse' && !item.off && e.currentTarget.focus({ preventScroll: true })}
                        onPointerUp={(e) => {
                          if (!pressed.current || e.pointerType !== 'mouse') return
                          pressed.current = false
                          choose(item, `${i}/${j}`)
                        }}
                        onClick={() => choose(item, `${i}/${j}`)}
                      >
                        <i className={s.tick} data-on={item.on ? '' : undefined} />
                        {item.tone && <i className={s.swatch} style={{ backgroundImage: `var(--tone-${item.tone})` }} />}
                        <span dir="auto">{item.label}</span>
                      </button>
                    </li>
                  )
                )}
              </ul>
            )}
          </li>
        ))}
      </ul>
      {right}
    </div>
  )
}
