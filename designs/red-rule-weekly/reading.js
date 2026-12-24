// The two things that happen while a visitor reads: pieces fade in, and the contents list keeps the place.
import { useEffect } from 'react'

// Pieces still below the window wait, unseen, until their rule reaches the lower fifth of it.
// They are hidden from here and never from the stylesheet, so without scripts nothing is missing.
export function useFade(root, issue) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const node = root.current
    const pieces = [...node.querySelectorAll('article')]
    const waiting = new Set(pieces.filter((a) => a.getBoundingClientRect().top > window.innerHeight))
    for (const a of waiting) a.dataset.fade = 'wait'
    let frame = 0

    const show = (a) => {
      if (waiting.delete(a)) a.dataset.fade = 'in'
    }
    // Measured, not observed: a piece passed over in one long jump has to appear as well.
    const look = () => {
      frame = 0
      // the last rule may never get as high as the line, so the end of the page counts too
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      const line = window.innerHeight * (atEnd ? 1 : 0.8)
      for (const a of [...waiting]) if (a.getBoundingClientRect().top <= line) show(a)
    }
    const soon = () => {
      if (!frame && waiting.size) frame = requestAnimationFrame(look)
    }
    // the keyboard can arrive before the scroll does
    const onFocus = (e) => {
      const a = e.target.closest?.('article')
      if (a) show(a)
    }
    window.addEventListener('scroll', soon, { passive: true })
    window.addEventListener('resize', soon)
    node.addEventListener('focusin', onFocus)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', soon)
      window.removeEventListener('resize', soon)
      node.removeEventListener('focusin', onFocus)
      for (const a of pieces) delete a.dataset.fade
    }
  }, [root, issue])
}

// The headline of the piece being read is red in the list. Back at the list itself,
// the red one is the furthest piece reached: that is where to pick up again.
export function usePlace(root, tab, issue) {
  useEffect(() => {
    const node = root.current
    const details = tab.current
    const contents = node.querySelector('#contents')
    const pieces = [...node.querySelectorAll('article')]
    const links = [...node.querySelectorAll('a[data-to]')]
    const face = node.querySelector('[data-now]')
    let furthest = -1
    let shown = null
    let frame = 0

    const mark = (i) => {
      if (i === shown) return
      shown = i
      for (const a of links) {
        if (a.dataset.to === issue.pieces[i]?.id) a.setAttribute('aria-current', 'true')
        else a.removeAttribute('aria-current')
      }
      if (face && i >= 0) {
        face.textContent = issue.pieces[i].no || issue.pieces[i].label
        face.dataset.now = issue.pieces[i].no ? 'number' : 'word'
      }
    }
    const read = () => {
      frame = 0
      const listInView = contents.getBoundingClientRect().bottom > 0
      const line = window.innerHeight * (listInView ? 0.6 : 0.4)
      let now = -1
      pieces.forEach((a, i) => {
        if (a.getBoundingClientRect().top <= line) now = i
      })
      const doc = document.documentElement
      if (now >= 0 && window.scrollY > 0 && window.innerHeight + window.scrollY >= doc.scrollHeight - 4) now = pieces.length - 1
      // before the first scroll nobody has read further than the first piece, however short the page
      if (window.scrollY < 4 && furthest < 1) now = Math.min(now, 0)
      furthest = Math.max(furthest, now)
      node.dataset.tab = listInView ? 'off' : 'on'
      if (listInView && details?.open) details.open = false
      mark(listInView ? furthest : now)
    }
    const soon = () => {
      if (!frame) frame = requestAnimationFrame(read)
    }
    const shut = (back) => {
      if (!details?.open) return
      details.open = false
      if (back) details.querySelector('summary').focus()
    }
    const onKey = (e) => e.key === 'Escape' && shut(true)
    const onClick = (e) => {
      if (details?.open && (e.target.closest('a[data-to]') || !details.contains(e.target))) shut(false)
    }
    const onFocus = (e) => {
      if (details?.open && !details.contains(e.target)) shut(false)
    }

    read()
    window.addEventListener('scroll', soon, { passive: true })
    window.addEventListener('resize', soon)
    window.addEventListener('keydown', onKey)
    document.addEventListener('click', onClick)
    node.addEventListener('focusin', onFocus)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', soon)
      window.removeEventListener('resize', soon)
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('click', onClick)
      node.removeEventListener('focusin', onFocus)
      delete node.dataset.tab
    }
  }, [root, tab, issue])
}
