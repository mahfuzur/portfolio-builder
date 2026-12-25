import { useEffect, useMemo, useState } from 'react'
import { fonts } from './fonts'
import { makeModel } from './model'
import Plain from './Plain'
import Room from './Room'
import s from './room.module.css'

export default function GravityRoom({ resume, settings }) {
  const model = useMemo(() => makeModel(resume, settings), [resume, settings])
  // the list is what the server sends, and what stays without scripts
  const [mode, setMode] = useState('list')
  const [first, setFirst] = useState(true)
  const [again, setAgain] = useState(false)

  useEffect(() => {
    setMode('room')
    setFirst(false)
  }, [])

  const { colors, onColors } = model
  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = colors.wall
    return () => {
      document.body.style.background = was
    }
  }, [colors])

  const go = (to) => {
    setAgain(true)
    setMode(to)
    window.scrollTo(0, 0)
  }

  return (
    <div
      className={`${s.root} ${fonts}`}
      dir={model.rtl ? 'rtl' : 'ltr'}
      data-first={first || undefined}
      style={{
        '--wall': colors.wall,
        '--ink': colors.ink,
        '--heading': colors.heading,
        '--on-heading': onColors.heading,
        '--job': colors.job,
        '--on-job': onColors.job,
        '--project': colors.project,
        '--on-project': onColors.project,
        '--skill': colors.skill,
        '--on-skill': onColors.skill,
      }}
    >
      {mode === 'room' ? <Room model={model} again={again} onList={() => go('list')} /> : <Plain model={model} onRoom={first ? null : () => go('room')} />}
    </div>
  )
}
