import { useEffect, useMemo, useState } from 'react'
import Live from './Live'
import Plain from './Plain'
import { fontVars, plateFont } from './fonts'
import { makeModel } from './model'
import { buildRoom } from './room'
import s from './isometric-apartment.module.css'

export default function IsometricApartment({ resume, settings }) {
  const model = useMemo(() => makeModel(resume, settings), [resume, settings])
  const room = useMemo(() => buildRoom(model), [model])
  // 'plain' is what the server sends and what stays without WebGL 2; 'live' is the model of the flat
  const [mode, setMode] = useState('plain')
  const [able, setAble] = useState(false)
  const [waiting, setWaiting] = useState(true)

  useEffect(() => {
    let ok = false
    try {
      const probe = document.createElement('canvas').getContext('webgl2')
      ok = Boolean(probe)
      probe?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {}
    setAble(ok)
    setMode(ok ? 'live' : 'plain')
    setWaiting(false)
  }, [])

  const { colors } = model
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.table
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  return (
    <div
      className={`${s.root} ${fontVars}`}
      data-mode={mode}
      data-waiting={waiting || undefined}
      data-long={model.long || undefined}
      dir={model.rtl ? 'rtl' : 'ltr'}
      style={{ '--table': colors.table, '--wall': colors.wall, '--floor': colors.floor, '--teal': colors.armchair, '--accent': colors.accent, '--longest': model.longest, '--letters': [...model.name].length }}
    >
      <noscript>
        <style>{`.${s.plain}{animation:none!important;opacity:1!important}`}</style>
      </noscript>
      {mode === 'live' ? (
        <Live
          model={model}
          room={room}
          plateFont={plateFont}
          onPlain={() => setMode('plain')}
          onLost={() => {
            setAble(false)
            setMode('plain')
          }}
        />
      ) : (
        <Plain model={model} room={room} onRoom={able ? () => setMode('live') : null} />
      )}
    </div>
  )
}
