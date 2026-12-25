// The sound of the wall: a mains hum that grows with the number of lit signs, and a crackle when one catches.
// Nothing is created until the visitor turns the sound on.

export function createBuzz() {
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  const ctx = new Ctx()
  const out = ctx.createGain()
  out.gain.value = 0
  const soft = ctx.createBiquadFilter()
  soft.type = 'lowpass'
  soft.frequency.value = 900
  soft.connect(out)
  out.connect(ctx.destination)
  const tones = [
    [120, 'sawtooth', 0.5],
    [240, 'square', 0.12],
    [361, 'sawtooth', 0.08],
  ].map(([f, type, level]) => {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.value = f
    g.gain.value = level
    o.connect(g).connect(soft)
    o.start()
    return o
  })

  const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.12), ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2

  const crack = (delay, level) => {
    const src = ctx.createBufferSource()
    const band = ctx.createBiquadFilter()
    const g = ctx.createGain()
    src.buffer = noise
    band.type = 'bandpass'
    band.frequency.value = 2600
    g.gain.value = level
    src.connect(band).connect(g).connect(ctx.destination)
    src.start(ctx.currentTime + delay)
  }

  return {
    hum: (lit) => out.gain.setTargetAtTime(Math.min(0.03, 0.01 + lit * 0.003), ctx.currentTime, 0.04),
    // the same three moments as the strike in the style sheet
    strike: (cold) => (cold ? [[0, 0.05], [0.38, 0.07], [0.76, 0.1]] : [[0, 0.06]]).forEach(([t, v]) => crack(t, v)),
    pause: () => ctx.suspend(),
    resume: () => ctx.resume(),
    close: () => {
      tones.forEach((o) => o.stop())
      ctx.close()
    },
  }
}
