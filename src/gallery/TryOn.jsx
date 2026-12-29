// "Try with your résumé": the visitor drops or pastes a résumé file and every demo is drawn with it.
// The résumé stays in this browser (src/tryon.js). Nothing here sends it anywhere.
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { CONVERT_PROMPT } from '../../lib/convert-prompt.mjs'
import { clear, clearInvalid, onChange, readStored, store } from '../tryon'
import g from './gallery.module.css'
import s from './tryon.module.css'

const holdsFiles = (e) => [...e.dataTransfer.types].includes('Files')

export default function TryOn() {
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [errors, setErrors] = useState([])
  const [over, setOver] = useState(false)
  const [copied, setCopied] = useState('')
  const dialog = useRef(null)
  const status = useRef(null)
  const input = useRef(null)
  const prompt = useRef(null)

  useEffect(() => {
    const read = () => setName(readStored()?.name || '')
    read()
    const stop = onChange(read)
    clearInvalid()
    return stop
  }, [])

  const open = () => {
    setErrors([])
    setCopied('')
    dialog.current.showModal()
  }

  const use = (given) => {
    let result
    // the line in the strip must hold its new words before it gets the focus, or a screen reader reads the old ones
    flushSync(() => {
      result = store(given)
    })
    setErrors(result.ok ? [] : result.errors)
    if (!result.ok) return input.current.focus()
    setText('')
    dialog.current.close()
    // the button that opened the window is gone, so the keyboard goes on from the line that says what happened
    status.current.focus()
  }

  const remove = () => {
    flushSync(clear)
    status.current.focus()
  }

  const drop = async (e) => {
    if (!holdsFiles(e)) return
    e.preventDefault()
    setOver(false)
    const files = [...e.dataTransfer.files]
    if (files.length !== 1) return setErrors(['drop one file at a time'])
    const [file] = files
    if (!/\.json$/i.test(file.name) && file.type !== 'application/json') return setErrors([`${file.name} is not a .json file; the prompt below turns a CV into one`])
    try {
      const given = await file.text()
      setText(given)
      use(given)
    } catch {
      setErrors([`${file.name} could not be read; open it and paste its text here`])
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CONVERT_PROMPT)
      setCopied('Copied.')
    } catch {
      prompt.current.focus()
      prompt.current.select()
      setCopied('Your browser did not allow copying. The prompt is selected: copy it from there.')
    }
  }

  return (
    <aside className={s.strip} aria-label="Try with your résumé">
      <div className={s.stripIn}>
        <p ref={status} tabIndex={-1} className={s.status}>
          {name ? (
            <>
              The live demos show the résumé of <b dir="auto">{name}</b>.
            </>
          ) : (
            'See the live demos with your own details.'
          )}
        </p>
        {name ? (
          <button type="button" className={s.small} onClick={remove}>
            Remove résumé
          </button>
        ) : (
          <button type="button" className={s.small} aria-haspopup="dialog" onClick={open}>
            Try with your résumé
          </button>
        )}
      </div>

      <dialog ref={dialog} className={s.dialog} aria-labelledby="tryon-title">
        <div className={s.head}>
          <h2 id="tryon-title">Try with your résumé</h2>
          <button type="button" className={s.small} onClick={() => dialog.current.close()}>
            Close
          </button>
        </div>
        <p className={s.note}>Your résumé stays in this browser. It is not uploaded, and you can remove it at any time. A photo that is only a link is left out, because showing it would contact another website.</p>

        <form
          className={s.drop}
          data-over={over || undefined}
          onSubmit={(e) => {
            e.preventDefault()
            use(text)
          }}
          onDragOver={(e) => {
            if (!holdsFiles(e)) return
            e.preventDefault()
            setOver(true)
          }}
          onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(false)}
          onDrop={drop}
        >
          <label htmlFor="tryon-text">Drop your résumé file (.json) here, or paste its text</label>
          <textarea ref={input} id="tryon-text" dir="ltr" rows={7} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} autoComplete="off" aria-invalid={errors.length > 0} aria-describedby="tryon-errors" />
          <div id="tryon-errors" role="alert">
            {errors.length > 0 && (
              <div className={s.errors}>
                <p>{errors.length === 1 ? 'One thing to fix:' : `${errors.length} things to fix:`}</p>
                <ul>
                  {errors.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <button type="submit" className={g.primary} disabled={!text.trim()}>
            Show the demos with it
          </button>
        </form>

        <div className={s.convert}>
          <h3 id="tryon-convert">No résumé file yet?</h3>
          <p id="tryon-how">Copy this prompt into an AI chat app and send it in one message with your CV. Its first answer already holds your résumé file: paste that answer in the box above. The questions under the file can wait.</p>
          <textarea ref={prompt} readOnly rows={4} value={CONVERT_PROMPT} aria-labelledby="tryon-convert" aria-describedby="tryon-how" />
          <div className={s.copy}>
            <button type="button" className={g.secondary} onClick={copy}>
              Copy the prompt
            </button>
            <span role="status">{copied}</span>
          </div>
        </div>
      </dialog>
    </aside>
  )
}
