// The hiss between stations. Made in the browser, and only after the visitor has switched it on.
export function hiss() {
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return null
  const ctx = new Audio()
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const src = ctx.createBufferSource()
  src.buffer = noise
  src.loop = true
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 1500
  band.Q.value = 0.5
  const air = ctx.createGain()
  air.gain.value = 0
  // the thin whistle that slides down as a signal comes near
  const tone = ctx.createOscillator()
  const whistle = ctx.createGain()
  whistle.gain.value = 0
  src.connect(band).connect(air).connect(ctx.destination)
  tone.connect(whistle).connect(ctx.destination)
  src.start()
  tone.start()
  return {
    set(signal, distance) {
      const t = ctx.currentTime
      air.gain.setTargetAtTime((1 - signal) * 0.045, t, 0.05)
      band.frequency.setTargetAtTime(900 + distance * 220, t, 0.08)
      tone.frequency.setTargetAtTime(180 + distance * 330, t, 0.03)
      whistle.gain.setTargetAtTime(signal > 0.05 && signal < 0.97 ? 0.006 : 0, t, 0.06)
    },
    pause: (off) => (off ? ctx.suspend() : ctx.resume()),
    close: () => ctx.close(),
  }
}
