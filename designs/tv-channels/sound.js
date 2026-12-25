// The two noises of a set changing channel, made in the browser: a clunk and a short breath of static.
// Nothing is created until the visitor turns the sound on.
export function createSound() {
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return null
  const ctx = new Audio()
  const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.3), ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

  function play(node, level, at, length) {
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(level, at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
    node.connect(gain).connect(ctx.destination)
    node.start(at)
    node.stop(at + length)
  }
  const clunk = (level = 0.25) => {
    const thump = ctx.createOscillator()
    thump.type = 'triangle'
    thump.frequency.setValueAtTime(190, ctx.currentTime)
    thump.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.07)
    play(thump, level, ctx.currentTime, 0.09)
  }
  const hiss = () => {
    const source = ctx.createBufferSource()
    source.buffer = noise
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 2600
    band.Q.value = 0.4
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.09, ctx.currentTime)
    gain.gain.setValueAtTime(0.09, ctx.currentTime + 0.22)
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.28)
    source.connect(band).connect(gain).connect(ctx.destination)
    source.start()
  }
  return {
    channel: () => {
      clunk()
      hiss()
    },
    key: () => clunk(0.1),
    close: () => ctx.close(),
  }
}
