// A text to take along: a read-only box that shows it and a button that copies it. Nothing is sent or stored.
// The box is a block of text and not a <textarea>, so a short prompt is shown whole at every width.
import { useEffect, useRef, useState } from 'react'
import s from './gallery.module.css'

export default function Copy({ text, label, button, quiet = false, long = false }) {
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
      window.getSelection().selectAllChildren(box.current)
      setSaid('Not copied. The text is selected: copy it.')
      // longer than after a copy, because the person still has something to do
      timer.current = setTimeout(() => setSaid(''), 12000)
    }
  }

  return (
    <div className={s.copy}>
      <div ref={box} className={long ? `${s.copyBox} ${s.copyLong}` : s.copyBox} role="textbox" aria-readonly="true" aria-multiline="true" aria-label={label} tabIndex={0} dir="ltr">
        {text}
      </div>
      <div className={s.copyRow}>
        <button type="button" className={quiet ? s.secondary : s.primary} onClick={copy}>
          {button}
        </button>
        <span aria-live="polite">{said}</span>
      </div>
    </div>
  )
}
