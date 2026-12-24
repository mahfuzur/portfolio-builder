import { useEffect, useRef, useState } from 'react'
import { Mesh, Program, Renderer, Texture, Triangle } from 'ogl'
import { useLamp } from './lamp'
import css from './lantern.module.css'

// The fog is one fragment shader on a small buffer that covers the viewport.
// Headings marked data-cast are drawn into a second small canvas, and each fog
// pixel looks along the line to the light: where a letter stands in the way,
// the fog stays dark. That is what makes the letters throw shadows.

const SCALE = 0.5

const vertex = `
attribute vec2 position;
attribute vec2 uv;
varying vec2 vUv;
void main() {
  vUv = vec2(uv.x, 1.0 - uv.y);
  gl_Position = vec4(position, 0.0, 1.0);
}`

const fragment = `
precision highp float;
varying vec2 vUv;
uniform vec2 uSize;
uniform vec2 uLamp;
uniform float uTime, uScroll, uGlow, uFog, uLit, uDawn, uCast, uReach;
uniform vec3 uFlame;
uniform sampler2D tNoise, tCast;

float hash(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

void main() {
  vec2 px = vUv * uSize;
  vec2 q = (px + vec2(0.0, uScroll * 0.35)) / 1100.0;
  float t = uTime;

  float a = texture2D(tNoise, q * 0.42 + vec2(t * 0.0045, t * 0.0016)).r;
  float b = texture2D(tNoise, q * 0.95 + vec2(-t * 0.0075, t * 0.003) + a * 0.22).g;
  float c = texture2D(tNoise, q * 2.3 + vec2(t * 0.011, -t * 0.005) + b * 0.12).r;
  float smoke = smoothstep(0.33, 0.78, a * 0.48 + b * 0.38 + c * 0.2);

  float d = distance(px, uLamp);
  float grain = hash(gl_FragCoord.xy);

  float shade = 1.0;
  if (uCast > 0.5 && d < uReach * 2.2) {
    float occ = 0.0;
    for (int i = 0; i < 26; i++) {
      float f = (float(i) + grain) / 26.0;
      float toLamp = (1.0 - f) * d;
      float w = smoothstep(14.0, 60.0, toLamp) * exp(-f * d / 300.0);
      occ += texture2D(tCast, mix(vUv, uLamp / uSize, f)).r * w;
    }
    shade = exp(-occ * d / 380.0 * 1.3);
  }

  float r = d / uReach;
  float halo = exp(-r * 2.6) * 0.62;
  float core = 0.21 / (1.0 + r * r * 40.0);
  float lampLight = (halo * (0.30 + smoke * 1.05) + core) * mix(0.16, 1.0, shade) * uGlow;

  vec3 ink = vec3(0.022, 0.030, 0.048);
  vec3 moon = vec3(0.36, 0.47, 0.64);

  float edge = 0.55 + 0.45 * (1.0 - vUv.y);
  vec3 col = ink;
  col += moon * smoke * edge * (0.15 + 0.10 * uLit) * uFog;
  col += moon * uLit * 0.035;
  col += uFlame * lampLight * mix(1.0, 0.45, uLit);

  // first light, low on the horizon
  float rise = smoothstep(0.05, 0.62, vUv.y) * uDawn;
  col += vec3(0.05, 0.10, 0.19) * rise * (0.8 + smoke * 0.35);
  col += vec3(0.40, 0.19, 0.08) * smoothstep(0.42, 0.80, vUv.y) * (0.8 + smoke * 0.3) * uDawn;

  col += (grain - 0.5) / 160.0;
  gl_FragColor = vec4(col, 1.0);
}`

// Tiling value noise: slow fields in red, finer ones in green.
function noisePixels(n) {
  const data = new Uint8Array(n * n * 4)
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const field = (octaves) => {
    const layers = octaves.map((cells) => ({
      cells,
      grid: Float32Array.from({ length: cells * cells }, rnd),
    }))
    return (x, y) => {
      let v = 0
      let amp = 0.5
      let sum = 0
      for (const { cells, grid } of layers) {
        const fx = (x / n) * cells
        const fy = (y / n) * cells
        const ix = Math.floor(fx)
        const iy = Math.floor(fy)
        const sx = (fx - ix) ** 2 * (3 - 2 * (fx - ix))
        const sy = (fy - iy) ** 2 * (3 - 2 * (fy - iy))
        const g = (i, j) => grid[(j % cells) * cells + (i % cells)]
        const top = g(ix, iy) + (g(ix + 1, iy) - g(ix, iy)) * sx
        const low = g(ix, iy + 1) + (g(ix + 1, iy + 1) - g(ix, iy + 1)) * sx
        v += (top + (low - top) * sy) * amp
        sum += amp
        amp *= 0.55
      }
      return v / sum
    }
  }
  const red = field([4, 8, 16, 32])
  const green = field([5, 11, 23, 47])
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4
      data[i] = red(x, y) * 255
      data[i + 1] = green(x, y) * 255
      data[i + 3] = 255
    }
  return data
}

// Every letter of a heading, positioned relative to the heading's box. Scripts
// whose letters join up are read word by word, so they keep their shapes.
const SINGLE = /^[\u0020-\u024f\u0370-\u052f\u2010-\u201f]+$/
function readLetters(el) {
  const box = el.getBoundingClientRect()
  const letters = []
  const range = document.createRange()
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode
    const parent = getComputedStyle(node.parentElement)
    const font = `${parent.fontStyle} ${parent.fontSize} ${parent.fontFamily}`
    const rtl = parent.direction === 'rtl'
    for (const { 0: c, index } of node.data.matchAll(SINGLE.test(node.data) ? /\S/gu : /\S+/gu)) {
      range.setStart(node, index)
      range.setEnd(node, index + c.length)
      const r = range.getBoundingClientRect()
      letters.push({ c, font, rtl, x: r.left - box.left, y: r.top - box.top })
    }
  }
  return { el, letters }
}

// "#e8954a" as light: a little deeper than on paper, because the fog adds it to blue.
const light = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 1.2 * 1.08)

export default function Fog({ ember, onReady }) {
  const { lamp } = useLamp()
  const host = useRef(null)
  const glow = useRef(null)
  const [plain, setPlain] = useState(false)
  const tell = useRef(onReady)
  useEffect(() => {
    tell.current = onReady
  })

  useEffect(() => {
    if (!lamp) return
    const probe = document.createElement('canvas')
    const ok = probe.getContext('webgl2') || probe.getContext('webgl')
    ok?.getExtension('WEBGL_lose_context')?.loseContext()
    const fail = () => {
      setPlain(true)
      tell.current(false)
    }
    if (!ok) return fail()

    const root = host.current.parentElement
    let renderer
    try {
      renderer = new Renderer({ dpr: 1, depth: false, powerPreference: 'low-power' })
    } catch {
      return fail()
    }
    const gl = renderer.gl
    const canvas = gl.canvas
    host.current.appendChild(canvas)
    canvas.addEventListener('webglcontextlost', fail)

    const cast = document.createElement('canvas')
    const ink = cast.getContext('2d')
    const N = 128
    const tNoise = new Texture(gl, {
      image: noisePixels(N),
      width: N,
      height: N,
      wrapS: gl.REPEAT,
      wrapT: gl.REPEAT,
      generateMipmaps: false,
      flipY: false,
    })
    const tCast = new Texture(gl, { image: cast, generateMipmaps: false, flipY: false })
    const u = {
      uSize: { value: [1, 1] },
      uLamp: { value: [0, 0] },
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uGlow: { value: 1 },
      uFog: { value: 1 },
      uLit: { value: 0 },
      uDawn: { value: 0 },
      uCast: { value: 0 },
      uReach: { value: 460 },
      uFlame: { value: light(ember) },
      tNoise: { value: tNoise },
      tCast: { value: tCast },
    }
    const program = new Program(gl, { vertex, fragment, uniforms: u, depthTest: false })
    if (!gl.getProgramParameter(program.program, gl.LINK_STATUS)) {
      canvas.remove()
      return fail()
    }
    const mesh = new Mesh(gl, { geometry: new Triangle(gl), program })

    let casters = []
    let w = 0
    let h = 0
    let drawn = null
    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      renderer.setSize(Math.ceil(w * SCALE), Math.ceil(h * SCALE))
      canvas.style.width = canvas.style.height = ''
      cast.width = Math.ceil(w * SCALE)
      cast.height = Math.ceil(h * SCALE)
      u.uSize.value = [w, h]
      u.uReach.value = Math.max(300, Math.min(560, w * 0.42))
      casters = [...root.querySelectorAll('[data-cast]')].map(readLetters)
      drawn = null
      lamp.wake()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(root)
    window.addEventListener('resize', resize)
    document.fonts?.ready.then(() => !gone && resize())
    let gone = false
    resize()

    const drawCast = () => {
      ink.setTransform(1, 0, 0, 1, 0, 0)
      ink.fillStyle = '#000'
      ink.fillRect(0, 0, cast.width, cast.height)
      ink.setTransform(SCALE, 0, 0, SCALE, 0, 0)
      ink.fillStyle = '#fff'
      ink.textBaseline = 'alphabetic'
      let any = false
      for (const { el, letters } of casters) {
        const r = el.getBoundingClientRect()
        if (r.bottom < -40 || r.top > h + 40) continue
        any = true
        let font = ''
        let ascent = 0
        for (const l of letters) {
          if (l.font !== font) {
            ink.font = font = l.font
            ascent = ink.measureText('M').fontBoundingBoxAscent
          }
          ink.direction = l.rtl ? 'rtl' : 'ltr'
          ink.textAlign = 'left'
          ink.fillText(l.c, r.left + l.x, r.top + l.y + ascent)
        }
      }
      tCast.image = cast
      tCast.needsUpdate = true
      u.uCast.value = any ? 1 : 0
    }

    let sx = 0
    let sy = 0
    let told = false
    const off = lamp.on(host.current, (s) => {
      const moved = Math.abs(s.x - sx) + Math.abs(s.y - sy) > 0.6 || s.scroll !== drawn
      // the smoke alone drifts slowly enough for half rate
      if (!moved && s.frame % 2 && !lamp.still) return
      sx = s.x
      sy = s.y
      if (s.scroll !== drawn) {
        drawCast()
        drawn = s.scroll
      }
      u.uLamp.value = [s.x, s.y]
      u.uTime.value = s.t + 40
      u.uScroll.value = s.scroll
      u.uGlow.value = s.glow * (1 - s.hush * (0.42 + s.hold * 0.12)) * (1 + Math.sin(s.t * 5.1) * 0.018 + Math.sin(s.t * 2.3) * 0.025)
      u.uFog.value = s.fog
      u.uLit.value = s.lit
      u.uDawn.value = s.dawn
      renderer.render({ scene: mesh })
      if (!told) {
        told = true
        tell.current(true)
      }
    })

    return () => {
      gone = true
      off()
      ro.disconnect()
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('webglcontextlost', fail)
      canvas.remove()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [lamp, ember])

  useEffect(() => {
    if (!plain || !lamp) return
    return lamp.on(host.current, (s) => {
      if (glow.current) glow.current.style.transform = `translate(${s.x}px, ${s.y}px)`
    })
  }, [plain, lamp])

  return (
    <div ref={host} className={css.fog} aria-hidden="true">
      {plain && <div ref={glow} className={css.plainGlow} />}
    </div>
  )
}
