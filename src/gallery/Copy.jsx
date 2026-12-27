// A text to take along: a read-only box and a button that copies it. Nothing is sent or stored.
import { useEffect, useRef, useState } from 'react'
import s from './gallery.module.css'

export default function Copy({ text, label, button, rows = 5, quiet = false }) {
  const [said, setSaid] = useState('')
  const box = useRef(null)
  const timer = useRef(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = async () => {
    clearTimeout(timer.current)
    // emptied first, so a screen reader hears the same word again after a second press
    setSaid('')
    try {
      await navigator.clipboard.writeText(text)
      setSaid('Copied')
      // a page can hold two of these, and only the last one copied is on the clipboard
      timer.current = setTimeout(() => setSaid(''), 6000)
    } catch {
      box.current.focus()
      box.current.select()
      setSaid('Not copied. The text is selected: copy it.')
    }
  }

  return (
    <div className={s.copy}>
      <textarea ref={box} readOnly rows={rows} value={text} aria-label={label} dir="ltr" spellCheck={false} />
      <div className={s.copyRow}>
        <button type="button" className={quiet ? s.secondary : s.primary} onClick={copy}>
          {button}
        </button>
        <span aria-live="polite">{said}</span>
      </div>
    </div>
  )
}
