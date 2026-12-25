import { useEffect, useMemo, useState } from 'react'
import Live from './Live'
import Plain from './Plain'
import { build } from './model'
import { fonts } from './fonts'
import s from './molecule.module.css'

export default function MoleculeModel({ resume, settings }) {
  // the server does not know today's date, so a current job's length is only counted to it in the browser
  const [today, setToday] = useState('')
  const [mode, setMode] = useState('plain')
  const [waiting, setWaiting] = useState(true)
  const data = useMemo(() => build(resume, settings, today), [resume, settings, today])

  useEffect(() => {
    let able = false
    try {
      const probe = document.createElement('canvas').getContext('webgl2')
      able = Boolean(probe)
      probe?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {}
    setToday(new Date().toISOString().slice(0, 10))
    setMode(able ? 'live' : 'plain')
    setWaiting(false)
  }, [])

  const { bench } = data.colors
  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = bench
    return () => {
      document.body.style.background = was
    }
  }, [bench])

  const vars = Object.fromEntries(Object.entries(data.colors).map(([k, v]) => [`--${k}`, v]))
  return (
    <div className={`${s.root} ${fonts}`} data-mode={mode} data-waiting={waiting || undefined} dir={data.dir} style={vars}>
      <noscript>
        <style>{`.${s.root}[data-waiting] > * { animation: none; }`}</style>
      </noscript>
      {mode === 'live' ? <Live data={data} onLost={() => setMode('plain')} /> : <Plain data={data} />}
    </div>
  )
}
