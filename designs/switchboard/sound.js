// Two small noises made on the spot: a plug going home, and a lamp's relay. Nothing plays until the visitor asks.
export function noises() {
  let ctx = null
  const knock = (at, pitch, length, loud) => {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'triangle'
    o.frequency.setValueAtTime(pitch, at)
    o.frequency.exponentialRampToValueAtTime(pitch * 0.45, at + length)
    g.gain.setValueAtTime(loud, at)
    g.gain.exponentialRampToValueAtTime(0.0001, at + length)
    o.connect(g).connect(ctx.destination)
    o.start(at)
    o.stop(at + length)
  }
  return {
    on() {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)()
      ctx.resume()
    },
    off() {
      ctx?.suspend()
    },
    plug() {
      if (ctx?.state !== 'running') return
      knock(ctx.currentTime, 210, 0.09, 0.22)
      knock(ctx.currentTime + 0.012, 1500, 0.02, 0.05)
    },
    lamp() {
      if (ctx?.state !== 'running') return
      knock(ctx.currentTime + 0.06, 900, 0.03, 0.07)
      knock(ctx.currentTime + 0.12, 1200, 0.03, 0.06)
    },
    close() {
      ctx?.close()
      ctx = null
    },
  }
}
