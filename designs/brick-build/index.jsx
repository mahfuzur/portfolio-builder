import { useEffect, useMemo, useState } from 'react'
import Live from './Live'
import Plain from './Plain'
import { inkOn, mix } from './colors'
import { fontClass } from './fonts'
import { makeModel } from './model'
import s from './brick.module.css'

export default function BrickBuild({ resume, settings }) {
  const model = useMemo(() => makeModel(resume, settings), [resume, settings])
  // the plain page is what the server sends, and what stays without scripts or WebGL
  const [mode, setMode] = useState('plain')
  const [able, setAble] = useState(false)
  const [first, setFirst] = useState(true)

  useEffect(() => {
    let ok = false
    try {
      const probe = document.createElement('canvas').getContext('webgl2')
      ok = Boolean(probe)
      probe?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {}
    setAble(ok)
    setMode(ok ? 'live' : 'plain')
    setFirst(false)
  }, [])

  const { colors } = model
  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = colors.table
    return () => {
      document.body.style.background = was
    }
  }, [colors])

  return (
    <div
      className={`${s.root} ${fontClass}`}
      dir={model.rtl ? 'rtl' : 'ltr'}
      data-first={first || undefined}
      style={{ '--red': colors.red, '--yellow': colors.yellow, '--blue': colors.blue, '--on-blue': inkOn(colors.blue), '--on-yellow': inkOn(colors.yellow), '--blue-lo': mix(colors.blue, '#000000', 0.32), '--yellow-lo': mix(colors.yellow, '#000000', 0.3), '--plate': colors.plate, '--plate-lo': mix(colors.plate, '#000000', 0.3), '--plate-hi': mix(colors.plate, '#ffffff', 0.18), '--table': colors.table }}
    >
      {mode === 'live' ? (
        <Live
          model={model}
          onPlain={() => setMode('plain')}
          onLost={() => {
            setAble(false)
            setMode('plain')
          }}
        />
      ) : (
        <Plain model={model} onBuild={able ? () => setMode('live') : null} />
      )}
    </div>
  )
}
