// Every noise is made from oscillators and a little hiss. Nothing plays until the visitor switches it on.
export class Sound {
  on = false

  toggle() {
    this.on = !this.on
    if (!this.on) {
      this.ctx?.suspend()
      return false
    }
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return (this.on = false)
    if (!this.ctx) {
      this.ctx = new Ctx()
      this.out = this.ctx.createGain()
      this.out.gain.value = 0.5
      this.out.connect(this.ctx.destination)
      const n = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate)
      const d = n.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      this.noise = n
      // the hum of the cabinet
      for (const [f, v] of [[50, 0.05], [100, 0.028], [150, 0.008]]) {
        const o = this.ctx.createOscillator()
        const g = this.ctx.createGain()
        o.frequency.value = f
        g.gain.value = v
        o.connect(g).connect(this.out)
        o.start()
      }
    }
    this.ctx.resume()
    return true
  }

  tone(freq, to, length, loud, type = 'sine', wait = 0) {
    if (!this.on) return
    const t = this.ctx.currentTime + wait
    const o = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length)
    g.gain.setValueAtTime(loud, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + length)
    o.connect(g).connect(this.out)
    o.start(t)
    o.stop(t + length + 0.02)
  }

  hiss(freq, length, loud) {
    if (!this.on) return
    const t = this.ctx.currentTime
    const s = this.ctx.createBufferSource()
    const f = this.ctx.createBiquadFilter()
    const g = this.ctx.createGain()
    s.buffer = this.noise
    f.type = 'lowpass'
    f.frequency.value = freq
    g.gain.setValueAtTime(loud, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + length)
    s.connect(f).connect(g).connect(this.out)
    s.start(t, 0, length + 0.05)
  }

  key() { this.tone(1180, 1180, 0.07, 0.08, 'square') }
  wrong() { this.tone(230, 180, 0.28, 0.1, 'square') }
  motor(seconds) { this.tone(92, 104, seconds, 0.12, 'sawtooth') }
  thud(speed) {
    const v = Math.min(1, speed / 1300)
    this.tone(120, 42, 0.2, 0.7 * v)
    this.hiss(500, 0.12, 0.5 * v)
  }
  clink(speed) { this.tone(2100 + Math.random() * 900, 1900, 0.16, Math.min(0.14, speed / 5000), 'triangle') }
  flap() { this.hiss(900, 0.16, 0.25) }

  close() {
    this.on = false
    this.ctx?.close()
    this.ctx = null
  }
}
