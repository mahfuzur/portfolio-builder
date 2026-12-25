// A plucked steel tooth, made in the browser. Nothing here exists until the visitor asks for sound.
export function comb() {
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return null
  const ctx = new Audio()
  const out = ctx.createGain()
  out.gain.value = 0.55
  const guard = ctx.createDynamicsCompressor()
  out.connect(guard).connect(ctx.destination)
  let ringing = 0
  return {
    // `wait` places the pluck inside the frame that found it; `soft` is for a band that is being wound on
    pluck(note, wait = 0, soft = false) {
      if (ringing > 40 || ctx.state !== 'running') return
      const at = ctx.currentTime + 0.01 + wait
      const hz = 440 * 2 ** ((note - 69) / 12)
      // a tooth rings nearly pure, with two short overtones that are not in tune with it: that is the tinkle
      const ring = soft ? 0.35 : 2.4 - (note - 50) * 0.028
      for (const [times, level, long] of [[1, 0.2, 1], [2.99, 0.045, 0.34], [6.24, 0.022, 0.12]]) {
        if (hz * times > 15000) continue
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.frequency.value = hz * times
        g.gain.setValueAtTime(0.0001, at)
        g.gain.exponentialRampToValueAtTime(level * (soft ? 0.45 : 1), at + 0.004)
        g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.08, ring * long))
        o.connect(g).connect(out)
        o.start(at)
        o.stop(at + Math.max(0.08, ring * long) + 0.02)
        if (times === 1) {
          ringing++
          o.onended = () => {
            ringing--
            g.disconnect()
          }
        } else o.onended = () => g.disconnect()
      }
    },
    on: () => ctx.resume(),
    off: () => ctx.suspend(),
    close: () => ctx.close(),
  }
}
