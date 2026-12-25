import { useEffect, useMemo, useState } from 'react'
import { families, fontVars } from './fonts'
import Live from './Live'
import Plain from './Plain'
import { makeModel } from './model'
import s from './orbital.module.css'

export default function OrbitalSystem({ resume, settings }) {
  const model = useMemo(() => makeModel(resume, settings), [resume, settings])
  // 'plain' is what the server sends and what stays when nothing can be drawn
  const [mode, setMode] = useState('plain')
  const [waiting, setWaiting] = useState(true)

  useEffect(() => {
    let ok = false
    try {
      ok = Boolean(document.createElement('canvas').getContext('2d'))
    } catch {}
    setMode(ok ? 'live' : 'plain')
    setWaiting(false)
  }, [])

  const { colors } = model
  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = colors.space
    return () => {
      document.body.style.background = was
    }
  }, [colors])

  const vars = Object.fromEntries(['space', 'star', 'orbit', 'text'].map((k) => [`--${k}`, colors[k]]))
  return (
    <div className={`${s.root} ${fontVars}`} data-mode={mode} data-waiting={waiting || undefined} style={vars}>
      {mode === 'live' ? <Live model={model} families={families} onFail={() => setMode('plain')} /> : <Plain model={model} />}
    </div>
  )
}
