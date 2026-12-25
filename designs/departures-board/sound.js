// The rattle of the flaps, made here from short bursts of noise. Nothing is created until the visitor asks for it.
export function createRattle() {
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return null
  const ctx = new Audio()
  const out = ctx.createGain()
  out.gain.value = 0.5
  out.connect(ctx.destination)
  // four slightly different clacks: a hard edge, then a small woody knock
  const clacks = [0, 1, 2, 3].map((n) => {
    const len = Math.floor(ctx.sampleRate * 0.03)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = buf.getChannelData(0)
    const pitch = 900 + n * 260
    for (let i = 0; i < len; i++) {
      const t = i / ctx.sampleRate
      d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 420) * 0.8 + Math.sin(t * pitch * 6.283) * Math.exp(-t * 260) * 0.35
    }
    return buf
  })
  let last = 0
  return {
    land(count) {
      const now = ctx.currentTime
      if (ctx.state !== 'running' || now - last < 0.012) return
      last = now
      const src = ctx.createBufferSource()
      const gain = ctx.createGain()
      src.buffer = clacks[Math.floor(Math.random() * clacks.length)]
      src.playbackRate.value = 0.85 + Math.random() * 0.3
      gain.gain.value = Math.min(0.7, 0.07 * Math.sqrt(count))
      src.connect(gain).connect(out)
      src.start()
    },
    start: () => ctx.resume(),
    stop: () => ctx.suspend(),
    close: () => ctx.close(),
  }
}
