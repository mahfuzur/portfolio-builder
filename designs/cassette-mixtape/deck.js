// The player's works: which tape is in, which side is up, how far it has run, and the drawing of reels and counter.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { packs } from './Tape'
import { clunk, hiss, quiet } from './sound'

const chars = (t) => [...(t.hand + (t.print || ''))].length
const seconds = (t) => Math.min(9, Math.max(3.2, 2.2 + chars(t) / 24))
const COUNT = 5.3 // turns of the counter's last drum per second

export const isReduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function useDeck(tapes, { pace, loud }) {
  const [state, setState] = useState({ tape: 0, side: 0, track: 0, playing: false, lid: false, key: '', ended: false, turning: false, gone: false })
  const live = useRef(state)
  const pos = useRef(0)
  const goal = useRef(null)
  const angle = useRef(0)
  const base = useRef(0) // what the counter stood at when this side began
  const timers = useRef([])
  const refs = useMemo(() => ({ packA: { current: null }, packB: { current: null }, hubA: { current: null }, hubB: { current: null }, drums: { current: [] }, line: { current: null } }), [])

  const set = useCallback((next) => {
    live.current = { ...live.current, ...next }
    setState(live.current)
  }, [])
  const later = useCallback((fn, ms) => timers.current.push(setTimeout(fn, isReduced() ? 0 : ms)), [])
  const hush = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }, [])

  const times = useMemo(
    () => tapes.map((t) => t.sides.map((x) => {
      const starts = [0]
      for (const k of x.tracks) starts.push(starts[starts.length - 1] + seconds(k) / pace)
      return starts
    })),
    [tapes, pace]
  )
  const starts = () => times[live.current.tape]?.[live.current.side] || [0, 1]
  const total = () => starts()[starts().length - 1]

  const paint = useCallback(() => {
    const at = pos.current
    const st = times[live.current.tape]?.[live.current.side] || [0, 1]
    const all = st[st.length - 1]
    const [a, b] = packs(Math.min(1, at / all))
    refs.packA.current?.setAttribute('r', a.toFixed(2))
    refs.packB.current?.setAttribute('r', b.toFixed(2))
    refs.hubA.current?.setAttribute('transform', `rotate(${((angle.current * 36) / a).toFixed(1)})`)
    refs.hubB.current?.setAttribute('transform', `rotate(${((angle.current * 36) / b).toFixed(1)})`)
    // three drums: each one is carried round by the last tenth of the one to its right
    const n = Math.max(0, base.current + at * COUNT)
    const ones = n % 10
    const carry = Math.max(0, ones - 9)
    const tens = (Math.floor(n / 10) % 10) + carry
    const far = Math.max(0, (Math.floor(n / 10) % 10) - 8) * carry
    const hundreds = (Math.floor(n / 100) % 10) + far
    ;[hundreds, tens, ones].forEach((d, i) => {
      if (refs.drums.current[i]) refs.drums.current[i].style.transform = `translateY(${(-d * 100) / 11}%)`
    })
    const k = live.current.track
    refs.line.current?.style.setProperty('--run', Math.min(1, Math.max(0, (at - st[k]) / Math.max(0.1, (st[k + 1] - st[k]) * 0.8))).toFixed(3))
  }, [refs, times])

  // the works only turn while something is moving, and not in a hidden page
  const running = state.playing || state.key === 'rewind' || state.key === 'forward'
  useEffect(() => {
    paint()
    if (!running) return
    let id = 0
    let last = 0
    const step = (now) => {
      const dt = Math.min(0.1, last ? (now - last) / 1000 : 0)
      last = now
      const st = starts()
      if (goal.current !== null) {
        const gap = goal.current - pos.current
        const move = Math.sign(gap) * Math.max(8, Math.abs(gap) * 9) * dt
        if (Math.abs(gap) <= Math.abs(move) || isReduced()) {
          pos.current = goal.current
          goal.current = null
          set({ key: '' })
        } else pos.current += move
        if (!isReduced()) angle.current += Math.sign(gap) * dt * 900
      } else if (live.current.playing) {
        pos.current += dt
        if (!isReduced()) angle.current += dt * 95
      }
      if (pos.current >= total()) {
        pos.current = total()
        clunk(true)
        quiet()
        paint()
        return set({ playing: false, key: '', ended: true })
      }
      let k = 0
      while (k < st.length - 2 && pos.current >= st[k + 1]) k++
      if (k !== live.current.track) set({ track: k })
      paint()
      id = requestAnimationFrame(step)
    }
    const wake = () => {
      cancelAnimationFrame(id)
      last = 0
      if (!document.hidden) id = requestAnimationFrame(step)
    }
    wake()
    document.addEventListener('visibilitychange', wake)
    return () => {
      cancelAnimationFrame(id)
      document.removeEventListener('visibilitychange', wake)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, state.tape, state.side, paint])
  useEffect(paint)
  useEffect(() => {
    if (loud && state.playing) hiss()
    else quiet()
  }, [loud, state.playing])
  useEffect(() => () => {
    hush()
    quiet()
  }, [hush])

  const play = () => {
    if (live.current.tape === null || live.current.turning || live.current.lid) return
    clunk()
    if (live.current.ended) pos.current = 0
    set({ playing: true, ended: false, track: live.current.ended ? 0 : live.current.track })
  }
  const stop = () => {
    clunk(true)
    goal.current = null
    set({ playing: false, key: 'stop' })
    later(() => live.current.key === 'stop' && set({ key: '' }), 150)
  }
  const seek = (k, key) => {
    if (live.current.tape === null || live.current.lid) return
    clunk()
    goal.current = Math.min(starts()[Math.max(0, k)] ?? total(), total())
    set({ key, ended: false })
  }
  const forward = () => seek(live.current.track + 1, 'forward')
  const rewind = () => {
    const k = live.current.track
    seek(!live.current.ended && pos.current - starts()[k] < 1.2 ? k - 1 : k, 'rewind')
  }
  const ready = (then) => {
    pos.current = 0
    goal.current = null
    set({ side: 0, track: 0, ended: false, ...then })
  }
  // turns the tape over and carries on from the start of the other side
  const flip = (track = 0, side = 1 - live.current.side, start = false) => {
    const { tape, playing, lid, turning } = live.current
    if (tape === null || lid || turning || !tapes[tape].sides[side]) return
    clunk()
    quiet()
    goal.current = null
    const go = playing || live.current.ended || start
    set({ key: 'flip', playing: false, lid: true, turning: true })
    later(() => {
      base.current += pos.current * COUNT
      pos.current = times[tape][side][track]
      set({ side, track, key: '', ended: false })
    }, 330)
    later(() => {
      clunk()
      set({ lid: false, turning: false })
    }, 560)
    if (go) later(play, 860)
  }
  const jump = (side, track) => {
    if (live.current.lid) return
    if (side !== live.current.side) return flip(track, side, true)
    goal.current = null
    pos.current = starts()[track]
    clunk()
    set({ track, playing: true, ended: false, key: '' })
  }
  const reset = () => {
    base.current = 0
  }
  return { state, live, refs, set, later, hush, play, stop, forward, rewind, flip, jump, ready, reset }
}
