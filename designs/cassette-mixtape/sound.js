// The player's own noises, made in the browser: a key going down, a key coming up, and tape hiss. Nothing is recorded,
// and nothing is heard until the visitor moves the switch.
let ctx = null
let on = false
let running = null

const noise = (seconds) => {
  const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const n = ctx.createBufferSource()
  n.buffer = b
  return n
}
const through = (node, type, freq, level) => {
  const f = ctx.createBiquadFilter()
  const g = ctx.createGain()
  f.type = type
  f.frequency.value = freq
  g.gain.value = level
  node.connect(f).connect(g).connect(ctx.destination)
  return g
}

export function turnSound(want) {
  on = want
  if (!want) return quiet()
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)()
    ctx.resume()
  } catch {
    on = false
  }
}
export function clunk(up) {
  if (!on || !ctx) return
  const t = ctx.currentTime
  const click = noise(0.05)
  through(click, 'bandpass', up ? 2100 : 1300, 0.5).gain.exponentialRampToValueAtTime(0.001, t + 0.045)
  click.start()
  const body = ctx.createOscillator()
  body.frequency.setValueAtTime(up ? 190 : 130, t)
  body.frequency.exponentialRampToValueAtTime(55, t + 0.08)
  through(body, 'lowpass', 600, 0.35).gain.exponentialRampToValueAtTime(0.001, t + 0.1)
  body.start()
  body.stop(t + 0.11)
}
export function hiss() {
  if (!on || !ctx || running) return
  const n = noise(2)
  n.loop = true
  through(n, 'highpass', 3800, 0.012)
  const motor = ctx.createOscillator()
  motor.frequency.value = 58
  through(motor, 'lowpass', 120, 0.018)
  n.start()
  motor.start()
  running = [n, motor]
}
export function quiet() {
  running?.forEach((x) => x.stop())
  running = null
}
export function closeSound() {
  quiet()
  ctx?.close()
  ctx = null
  on = false
}
