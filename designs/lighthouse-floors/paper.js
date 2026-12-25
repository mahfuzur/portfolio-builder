import { useEffect, useState } from 'react'

// A long sheet scrolls inside its paper. Says whether it must, and whether there is still more below.
export function usePaper(ref, here, key) {
  const [more, setMore] = useState('')
  useEffect(() => {
    const el = ref.current
    if (!here || !el) return undefined
    const look = () => setMore(el.scrollHeight <= el.clientHeight + 2 ? '' : el.scrollTop + el.clientHeight < el.scrollHeight - 4 ? 'below' : 'end')
    el.scrollTop = 0
    look()
    const eyes = new ResizeObserver(look)
    eyes.observe(el)
    el.addEventListener('scroll', look, { passive: true })
    return () => {
      eyes.disconnect()
      el.removeEventListener('scroll', look)
    }
  }, [ref, here, key])
  return more
}
export const reader = (more, name) => (more ? { tabIndex: 0, role: 'region', 'aria-label': `Notice in the ${name.toLowerCase()}` } : {})
