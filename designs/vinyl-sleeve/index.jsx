import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { crackle } from './crackle'
import Deck, { angleAt, REST } from './Deck'
import { fontVars } from './fonts'
import { bands, build, reading } from './model'
import Sleeve, { Plain } from './Sleeve'
import s from './sleeve.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['sleeve', 'teal', 'tomato', 'vinyl', 'plinth', 'text']
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const light = (hex) => {
  const h = hex.length === 4 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1)
  const [r, g, b] = [0, 2, 4].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export default function VinylSleeve({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const [live, setLive] = useState(false) // scripts have arrived
  const [view, setView] = useState('front') // front, inside or back of the sleeve
  const [at, setAt] = useState({ disc: 0, side: 0, track: 0 }) // track 0: the arm is up
  const [arm, setArm] = useState({ angle: REST, ms: 0, raised: false })
  const [motion, setMotion] = useState(settings?.opening === false ? '' : 'waiting') // where the record is on its way to
  const [spin, setSpin] = useState(false)
  const [ink, setInk] = useState('done') // the notes: none yet, run (appearing) or done
  const [ms, setMs] = useState(3000)
  const [now, setNow] = useState(m.latest)
  const [sound, setSound] = useState(false)
  const root = useRef(null)
  const audio = useRef(null)
  const pos = useRef({ disc: 0, side: 0, track: 0 }) // where things are headed
  const run = useRef(0)
  const busy = useRef(true)
  const queue = useRef(null)
  const heard = useRef(new Set())
  const timers = useRef(new Set())

  const wait = (time) =>
    new Promise((done) => {
      const id = setTimeout(() => {
        timers.current.delete(id)
        done()
      }, calm() ? Math.min(time, 20) : time)
      timers.current.add(id)
    })

  // Everything the turntable does goes through here: lift the arm, change side or disc if need be, and
  // lower the needle in the gap before the track.
  const go = useCallback(
    async (next) => {
      const from = pos.current
      const to = { ...from, ...next }
      if (busy.current) {
        queue.current = to
        return
      }
      const turn = ++run.current
      const moving = to.disc !== from.disc || to.side !== from.side
      pos.current = to
      setAt({ ...from, track: moving ? 0 : to.track })
      setInk('none')
      setSpin(false)
      setArm((a) => ({ ...a, ms: 200, raised: true }))
      audio.current?.level(false)
      if (moving) {
        busy.current = true
        await wait(240)
        setArm({ angle: REST, ms: 620, raised: true })
        await wait(640)
        if (to.disc !== from.disc) {
          setMotion('return')
          await wait(900)
          setAt({ ...to, track: 0 })
          setMotion('arrive')
          await wait(2100)
        } else {
          setMotion('flip')
          await wait(430)
          setAt({ ...to, track: 0 })
          await wait(440)
        }
        setMotion('')
        busy.current = false
        if (queue.current) {
          const q = queue.current
          queue.current = null
          if (q.disc !== to.disc || q.side !== to.side || q.track !== to.track) return go(q)
        }
        setAt(to)
      } else {
        await wait(280) // a dial turned quickly passes over the tracks between
        if (run.current !== turn) return
      }
      const tracks = m.discs[to.disc]?.[to.side]?.tracks || []
      const t = tracks[to.track - 1]
      if (!t) {
        setInk('done')
        setArm({ angle: REST, ms: 760, raised: true })
        await wait(780)
        if (run.current === turn) setArm({ angle: REST, ms: 200, raised: false })
        return
      }
      const today = new Date().toISOString().slice(0, 7)
      const band = bands(tracks, today)[to.track - 1]
      const start = angleAt(band.from + 0.8)
      setSpin(true)
      setArm({ angle: start, ms: 820, raised: true })
      await wait(860)
      if (run.current !== turn) return
      setArm({ angle: start, ms: 200, raised: false })
      await wait(400)
      if (run.current !== turn) return
      const time = reading(t)
      audio.current?.drop()
      audio.current?.level(true)
      setMs(time)
      setInk(calm() || heard.current.has(t.id) ? 'done' : 'run')
      heard.current.add(t.id)
      setArm({ angle: angleAt(band.to + 0.5), ms: calm() ? 0 : time, raised: false, even: true })
    },
    [m]
  )

  // the opening: the record slides out of the sleeve and across onto the platter
  useEffect(() => {
    const all = timers.current
    setLive(true)
    setNow(new Date().toISOString().slice(0, 7))
    const start = async () => {
      if (settings?.opening !== false && !calm()) {
        await wait(500)
        setMotion('arrive')
        await wait(2100)
      }
      setMotion('')
      busy.current = false
      if (queue.current) {
        const q = queue.current
        queue.current = null
        go(q)
      }
    }
    start()
    return () => {
      run.current++
      all.forEach(clearTimeout)
      all.clear()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => audio.current?.stop(), [])

  const play = (track) => {
    if (track) setView('inside')
    go({ track })
  }
  const flip = () => {
    const target = queue.current || pos.current
    if ((m.discs[target.disc] || []).length > 1) go({ side: target.side ? 0 : 1, track: 0 })
  }
  const other = (disc) => go({ disc, side: 0, track: 0 })
  const visit = ({ disc, side, track }) => {
    setView('inside')
    go({ disc, side, track })
  }
  const hold = (angle) => {
    if (busy.current) return
    run.current++
    pos.current = { ...pos.current, track: 0 }
    audio.current?.level(false)
    setSpin(false)
    setAt(pos.current)
    setInk('done')
    setArm({ angle, ms: 0, raised: true })
  }
  const toggleSound = () => {
    if (sound) {
      audio.current?.stop()
      audio.current = null
    } else {
      audio.current = crackle()
      audio.current.level(spin && !arm.raised)
    }
    setSound(!sound)
  }

  // Up and Down step through the tracks and F flips, from anywhere but the notes, which scroll with the arrows
  const keys = useRef(null)
  useEffect(() => {
    keys.current = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return
      const n = m.discs[at.disc]?.[at.side]?.tracks.length || 0
      if ((e.key === 'f' || e.key === 'F') && !e.repeat) return flip()
      if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || !n) return
      if (e.target instanceof Element && e.target.closest('[role="region"], [role="dialog"]')) return
      e.preventDefault()
      const to = Math.max(0, Math.min(n, at.track + (e.key === 'ArrowDown' ? 1 : -1)))
      if (to !== at.track) play(to)
    }
  })
  useEffect(() => {
    const onKey = (e) => keys.current(e)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const style = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]
  if (style['--plinth'] && light(style['--plinth']) > 0.3) style['--on-plinth'] = '#1d1613'
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--plinth')
    return () => {
      document.body.style.background = before
    }
  }, [])

  const t = m.discs[at.disc]?.[at.side]?.tracks[at.track - 1]
  return (
    <main ref={root} className={`${s.root} ${fontVars}`} dir={m.rtl ? 'rtl' : 'ltr'} style={style} data-live={live || undefined} data-motion={motion || undefined}>
      {!live && <Plain m={m} />}
      <div className={s.stage}>
        <Sleeve
          m={m}
          view={view}
          onView={setView}
          disc={at.disc}
          side={at.side}
          track={at.track}
          now={now}
          ink={ink}
          ms={ms}
          onInked={() => setInk('done')}
          onTrack={(n) => (n === at.track && !arm.raised ? go({ track: 0 }) : play(n))}
          onGo={visit}
          onFlip={flip}
        />
        <Deck
          m={m}
          disc={at.disc}
          side={at.side}
          track={at.track}
          arm={arm}
          motion={motion}
          spin={spin}
          sound={sound}
          now={now}
          onTrack={play}
          onFlip={flip}
          onDisc={other}
          onSound={toggleSound}
          onHold={hold}
        />
      </div>
      <p className={s.hear} role="status">
        {t ? `Playing side ${m.discs[at.disc][at.side].letter}, track ${at.track}, ${t.name}` : ''}
      </p>
    </main>
  )
}
