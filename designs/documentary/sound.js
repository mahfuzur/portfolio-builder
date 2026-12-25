// The optional sound: room tone and a few slow, soft notes, made in the browser. Off until asked for.
import { random } from './stills'

export function makeSound(seed) {
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return null
  const ctx = new Audio()
  const r = random(`${seed} sound`)
  const out = ctx.createGain()
  out.gain.value = 0
  out.connect(ctx.destination)

  // room tone: two seconds of noise with the top taken off, round and round
  const hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = hiss.getChannelData(0)
  let v = 0
  for (let i = 0; i < data.length; i++) data[i] = v = v * 0.96 + (r() - 0.5) * 0.08
  const tone = ctx.createBufferSource()
  tone.buffer = hiss
  tone.loop = true
  const low = ctx.createGain()
  low.gain.value = 0.1
  tone.connect(low).connect(out)
  tone.start()

  // an echo for the notes
  const echo = ctx.createDelay(1.5)
  echo.delayTime.value = 0.62
  const back = ctx.createGain()
  back.gain.value = 0.34
  const soft = ctx.createBiquadFilter()
  soft.type = 'lowpass'
  soft.frequency.value = 1300
  soft.connect(out)
  soft.connect(echo)
  echo.connect(back).connect(echo)
  echo.connect(out)

  const root = 174.6 * Math.pow(2, Math.floor(r() * 5) / 12)
  const scale = [0, 2, 4, 7, 9, 12, 14, 16]
  let step = Math.floor(r() * 5)
  let timer = 0
  const note = (semi, at, level, long) => {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.value = root * Math.pow(2, semi / 12)
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(level, at + 0.03)
    g.gain.exponentialRampToValueAtTime(0.0006, at + long)
    osc.connect(g).connect(soft)
    osc.start(at)
    osc.stop(at + long)
  }
  const phrase = () => {
    const now = ctx.currentTime + 0.05
    note([-12, -5, -8][Math.floor(r() * 3)], now, 0.13, 6)
    const many = 2 + Math.floor(r() * 3)
    for (let i = 0; i < many; i++) {
      step = Math.max(0, Math.min(scale.length - 1, step + Math.floor(r() * 5) - 2))
      note(scale[step], now + i * (0.75 + r() * 0.4), 0.1, 4)
    }
    timer = setTimeout(phrase, 4600 + r() * 2200)
  }

  let on = false
  return {
    set(next) {
      if (next === on) return
      on = next
      clearTimeout(timer)
      if (on) {
        ctx.resume()
        phrase()
      }
      out.gain.cancelScheduledValues(ctx.currentTime)
      out.gain.setTargetAtTime(on ? 0.6 : 0, ctx.currentTime, on ? 0.6 : 0.25)
    },
    close() {
      clearTimeout(timer)
      ctx.close()
    },
  }
}
