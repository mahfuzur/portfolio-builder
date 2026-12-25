import { useEffect, useMemo, useState } from 'react'
import { Lexend, Silkscreen } from 'next/font/google'
import Live from './Live'
import Plain from './Plain'
import { makeModel } from './model'
import { mix } from './palette'
import s from './voxel.module.css'

const sign = Silkscreen({ subsets: ['latin'], weight: ['400', '700'], variable: '--voxel-sign' })
const text = Lexend({ subsets: ['latin'], variable: '--voxel-text' })

export default function VoxelWorld({ resume, settings }) {
  const model = useMemo(() => makeModel(resume, settings), [resume, settings])
  // 'plain' is what the server sends and what stays without WebGL; 'live' is the model made of cubes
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
    const was = document.body.style.background
    document.body.style.background = mode === 'live' ? '#f6fafb' : colors.sky
    return () => {
      document.body.style.background = was
    }
  }, [colors, mode])

  const vars = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]))
  return (
    <div
      className={`${s.root} ${sign.variable} ${text.variable}`}
      data-mode={mode}
      data-waiting={waiting || undefined}
      dir={model.rtl ? 'rtl' : 'ltr'}
      style={{ ...vars, '--sky-lo': mix(colors.sky, '#ffffff', 0.55), '--wood': mix(colors.earth, '#4a2f25', 0.4), '--wood-hi': mix(colors.earth, '#ffffff', 0.3) }}
    >
      {mode === 'live' ? (
        <Live
          model={model}
          fonts={{ sign: `${sign.style.fontFamily}, sans-serif`, text: `${text.style.fontFamily}, sans-serif` }}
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
