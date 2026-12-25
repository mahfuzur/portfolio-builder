// The sound of a clean record's surface, made in the browser: a little hiss and a few pops. No recording.
export function crackle() {
  const ctx = new AudioContext()
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, rate * 7, rate)
  const d = buffer.getChannelData(0)
  let low = 0
  for (let i = 0; i < d.length; i++) {
    low += ((Math.random() * 2 - 1) - low) * 0.18
    d[i] = low * 0.05
  }
  for (let n = 0; n < 90; n++) {
    const at = Math.floor(Math.random() * (d.length - 400))
    const loud = 0.04 + Math.random() ** 5 * 0.55
    const long = 20 + Math.random() * 120
    for (let i = 0; i < 400; i++) d[at + i] += (Math.random() * 2 - 1) * loud * Math.exp(-i / long)
  }
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.loop = true
  const volume = ctx.createGain()
  volume.gain.value = 0
  source.connect(volume).connect(ctx.destination)
  source.start()
  return {
    level(down) {
      volume.gain.setTargetAtTime(down ? 0.5 : 0, ctx.currentTime, 0.05)
    },
    // the needle touching down
    drop() {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.setValueAtTime(95, ctx.currentTime)
      o.frequency.exponentialRampToValueAtTime(38, ctx.currentTime + 0.12)
      g.gain.setValueAtTime(0.35, ctx.currentTime)
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18)
      o.connect(g).connect(ctx.destination)
      o.start()
      o.stop(ctx.currentTime + 0.2)
    },
    stop() {
      ctx.close()
    },
  }
}
