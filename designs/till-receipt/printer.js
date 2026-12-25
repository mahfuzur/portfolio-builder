// The mechanics: paper that follows the scroll position one line feed at a time, and the cutter.
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'

export const FEED = 22 // one line feed, in pixels. Everything on the paper stands on this grid (--feed in the CSS).
const BEAT = 56 // milliseconds from one feed to the next: 40 moving (the CSS transition), the rest standing still
const CATCH_UP = 40 // further behind than this many lines, skip to the last few

const useBefore = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function usePrinter({ root, track, press, paper, stripe, slot, head, blade, run }) {
  // the paper is replaced on every reprint, so all of this starts again with `run`
  useBefore(() => {
    const r = root.current
    const p = paper.current
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let line = 0
    let timer = 0
    let slotTop = 0

    const target = () => Math.max(0, Math.round(window.scrollY / FEED))
    const place = () => {
      p.style.transform = `translate3d(0, ${-line * FEED}px, 0)`
    }
    // the print head crosses the slot once for each line; if feeds come faster than it can cross, it finishes first
    const cross = () => {
      const h = head.current
      if (!h || h.getAnimations().length) return
      h.animate([{ left: '0px', opacity: 1 }, { left: 'calc(100% - 58px)', opacity: 1 }], { duration: BEAT * 2, easing: 'linear' })
    }
    const feed = () => {
      low()
      const behind = target() - line
      if (!behind) {
        timer = 0
        return
      }
      const way = Math.sign(behind)
      const far = Math.abs(behind)
      line = far > CATCH_UP ? target() - way * 6 : line + way * Math.ceil(far / 4)
      place()
      cross()
      timer = setTimeout(feed, BEAT)
    }
    // the lamp on the housing comes on when the pink stripe has come out of the slot
    const low = () => {
      r.toggleAttribute('data-low', stripe.current.getBoundingClientRect().top < slotTop - FEED * 2)
    }
    const onScroll = () => {
      if (!r.hasAttribute('data-stepping')) low()
      else if (!timer) feed()
    }
    // The browser counts a link behind the printer as visible. One reached by keyboard is fed out above the slot.
    const onFocus = (e) => {
      if (!e.target.matches(':focus-visible')) return
      const foot = p.offsetTop + e.target.getBoundingClientRect().bottom - p.getBoundingClientRect().top
      if (foot - window.scrollY > slotTop - FEED) window.scrollTo({ top: foot - slotTop + FEED * 3, behavior: 'instant' })
    }
    const measure = () => {
      slotTop = slot.current.getBoundingClientRect().top
      if (r.hasAttribute('data-stepping')) track.current.style.height = `${press.current.offsetHeight}px`
      // a receipt that is already all out has nothing to scroll
      r.toggleAttribute('data-short', press.current.offsetHeight <= window.innerHeight + 2)
      low()
    }
    // Stepping: the page keeps its full height and scrolls as usual, the paper is pinned to the screen
    // and only moves in whole lines. Without it the paper is an ordinary page.
    const mode = () => {
      clearTimeout(timer)
      timer = 0
      if (still.matches) {
        r.removeAttribute('data-stepping')
        track.current.style.height = ''
        p.style.transform = ''
      } else {
        r.setAttribute('data-stepping', '')
        measure()
        line = target()
        p.style.transition = 'none'
        place()
        void p.offsetHeight
        p.style.transition = ''
      }
      measure()
    }
    mode()

    const size = new ResizeObserver(measure)
    size.observe(press.current)
    still.addEventListener('change', mode)
    const sheet = press.current
    sheet.addEventListener('animationend', low)
    sheet.addEventListener('focusin', onFocus)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      clearTimeout(timer)
      size.disconnect()
      sheet.removeEventListener('animationend', low)
      sheet.removeEventListener('focusin', onFocus)
      still.removeEventListener('change', mode)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', measure)
    }
  }, [root, track, press, paper, stripe, slot, head, run])

  // Cuts the paper at the slot and sends the printed length off the top. Resolves when it is gone.
  const busy = useRef(false)
  const cut = useCallback(async () => {
    if (busy.current) return false
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true
    busy.current = true
    const sheet = press.current
    const at = slot.current.getBoundingClientRect().top
    const top = sheet.getBoundingClientRect().top
    sheet.getAnimations().forEach((a) => a.finish())
    try {
      await blade.current.animate([{ transform: 'none' }, { transform: 'translateY(-7px)' }, { transform: 'none' }], { duration: 130 }).finished
      sheet.style.clipPath = `inset(-20px -60px ${Math.max(0, sheet.offsetHeight - (at - top))}px -60px)`
      await sheet.animate(
        [
          { transform: 'none', easing: 'ease-out' },
          { transform: 'translateY(-14px)', offset: 0.22, easing: 'cubic-bezier(.6,0,.9,.5)' },
          { transform: `translateY(${-at - 60}px)` },
        ],
        { duration: 560, fill: 'forwards' }
      ).finished
    } catch {
      // the page was left while the paper was on its way out
    }
    busy.current = false
    return true
  }, [press, slot, blade])

  return cut
}
