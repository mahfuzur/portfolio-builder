// What the air looks like at any hour. Eight known skies, each four colours from the top of the screen to the horizon,
// are mixed from the palette; every other hour lies between two of them.
import { contrast, isHex, mix, rgb } from './colour'

export const PALETTE = { dawn: '#f6c9a8', noon: '#5fa8dc', dusk: '#6b4c8a', night: '#101a33', cloud: '#fbf7f0', land: '#1d2430' }
export const BANDS = [0, 0.42, 0.74, 1] // where the four colours sit, from the top to the horizon

const BLUSH = rgb('#ea8c94')
const WHITE = [255, 255, 255]
const BLACK = [0, 0, 0]

export function palette(settings) {
  const chosen = settings?.colors || {}
  const p = {}
  for (const key of Object.keys(PALETTE)) p[key] = rgb(isHex(chosen[key]) ? chosen[key] : PALETTE[key])
  const { dawn, noon, dusk, night, cloud, land } = p
  const pale = (c, t) => mix(c, cloud, t)

  const skies = [
    [6, [mix(pale(noon, 0.66), dawn, 0.12), mix(pale(dawn, 0.6), noon, 0.07), pale(dawn, 0.12), pale(dawn, 0.42)]],
    [9, [pale(noon, 0.24), pale(noon, 0.5), pale(noon, 0.76), pale(dawn, 0.62)]],
    [12, [noon, pale(noon, 0.2), pale(noon, 0.48), pale(noon, 0.7)]],
    [15, [pale(noon, 0.06), pale(noon, 0.28), mix(pale(noon, 0.62), dawn, 0.22), pale(dawn, 0.36)]],
    [16.8, [mix(noon, dusk, 0.5), mix(mix(noon, dusk, 0.5), dawn, 0.5), mix(dawn, BLUSH, 0.3), pale(dawn, 0.12)]],
    [18, [mix(dusk, night, 0.12), mix(dusk, BLUSH, 0.03), mix(dusk, BLUSH, 0.37), mix(dawn, BLUSH, 0.34)]],
    [19.7, [mix(dusk, night, 0.7), mix(dusk, night, 0.42), mix(dusk, night, 0.08), mix(dusk, BLUSH, 0.4)]],
    [22, [mix(night, BLACK, 0.28), night, mix(night, dusk, 0.2), mix(night, dusk, 0.42)]],
  ]

  // tones for painting each kind of cloud
  const shade = pale(mix(noon, dusk, 0.3), 0.32)
  const day = { lit: mix(cloud, WHITE, 0.7), body: cloud, turn: mix(cloud, noon, 0.34), shade }
  p.tones = {
    morning: { ...day, lit: mix(mix(cloud, WHITE, 0.7), dawn, 0.14), body: mix(cloud, dawn, 0.12) },
    noon: day,
    afternoon: { ...day, lit: mix(mix(cloud, WHITE, 0.8), dawn, 0.12) },
    evening: { lit: mix(cloud, dawn, 0.55), body: mix(dawn, BLUSH, 0.45), turn: BLUSH, shade: dusk },
    mist: { lit: mix(cloud, WHITE, 0.5), body: pale(dawn, 0.55), turn: cloud, shade: cloud },
  }

  p.at = (hour) => {
    let i = 0
    while (i < skies.length - 2 && hour > skies[i + 1][0]) i++
    const [a, from] = skies[i]
    const [b, to] = skies[i + 1]
    const t = Math.min(1, Math.max(0, (hour - a) / (b - a)))
    return from.map((c, k) => mix(c, to[k], t))
  }
  // the sky just before the sun is up, only seen while the page opens
  p.early = p.at(6).map((c, i) => mix(c, dusk, [0.34, 0.26, 0.2, 0.12][i]))
  p.ground = (sky, light) => mix(land, mix(mix(sky[0], sky[2], 0.5), dusk, 0.35), 0.06 + 0.16 * light)
  // the disc of the sun is gold when it is low; the light round it is redder than the disc
  p.sun = (high) => mix(rgb('#ffd38f'), rgb('#fffbea'), Math.min(1, high * 1.7))
  p.shine = (high) => mix(rgb('#ff8f5e'), rgb('#fffbea'), Math.min(1, high * 1.5))
  // dark text by day and light text after dusk: whichever stands out better against that hour's sky
  p.ink = (hour) => {
    const sky = p.at(hour)
    const worst = (c) => Math.min(contrast(c, sky[0]), contrast(c, sky[1]))
    return worst(land) >= worst(cloud) ? land : cloud
  }
  return p
}
