// A soft struck tone made in the browser. Nothing is created until the visitor turns the sound on.
export function createSound() {
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  const ctx = new Ctx()
  const out = ctx.createGain()
  out.gain.value = 0.5
  const soft = ctx.createBiquadFilter()
  soft.type = 'lowpass'
  soft.frequency.value = 2400
  // a small room: a second of fading noise
  const room = ctx.createConvolver()
  const echo = ctx.createBuffer(2, ctx.sampleRate * 1.3, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const data = echo.getChannelData(c)
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3
  }
  room.buffer = echo
  const wet = ctx.createGain()
  wet.gain.value = 0.16
  out.connect(soft)
  soft.connect(ctx.destination)
  soft.connect(room)
  room.connect(wet)
  wet.connect(ctx.destination)

  return {
    ready: () => ctx.resume(),
    play(midi, wait, length, loud, low) {
      const at = ctx.currentTime + Math.max(0, wait)
      const hz = 440 * 2 ** ((midi - 69) / 12)
      const env = ctx.createGain()
      const peak = (loud ? 0.34 : 0.2) * (low ? 0.75 : 1)
      const hold = Math.min(2.6, length * 1.1 + 0.35)
      env.gain.setValueAtTime(0.0001, at)
      env.gain.exponentialRampToValueAtTime(peak, at + 0.012)
      env.gain.exponentialRampToValueAtTime(peak * 0.35, at + 0.012 + hold * 0.35)
      env.gain.exponentialRampToValueAtTime(0.0001, at + 0.02 + hold)
      env.connect(out)
      for (const [type, times, level] of [['triangle', 1, 0.8], ['sine', 2, 0.22], ['sine', 3.01, 0.06]]) {
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = type
        o.frequency.value = hz * times
        g.gain.value = level
        o.connect(g)
        g.connect(env)
        o.start(at)
        o.stop(at + hold + 0.05)
        if (times === 1) o.onended = () => env.disconnect()
      }
    },
    close: () => ctx.close(),
  }
}
