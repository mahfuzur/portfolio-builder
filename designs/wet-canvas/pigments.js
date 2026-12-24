// Primed canvas and ink stay fixed. The four pigments can be changed in design.json.
export const PAPER = '#f2f3ef'
export const INK = '#15202b'
export const DEFAULTS = { prussian: '#12304f', vermilion: '#d23a1c', naples: '#f1c65f', celadon: '#c3d6ce' }

const cache = {}
export function rgb(hex) {
  return (cache[hex] ||= [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255))
}

export const mix = (a, b, t) => {
  const x = rgb(a)
  const y = rgb(b)
  return '#' + x.map((v, i) => Math.round((v + (y[i] - v) * t) * 255).toString(16).padStart(2, '0')).join('')
}

const light = (hex) => rgb(hex).reduce((sum, v, i) => sum + v ** 2.2 * [0.2126, 0.7152, 0.0722][i], 0)

/*
 * Everything the paintings are mixed from. Pairs are the two tones one brush carries.
 * Blue must stay dark, because the bare lettering is read against it, and the two pale
 * pigments must stay pale, because ink is printed on them; other values are ignored.
 */
export function pigmentSet(colors = {}) {
  const pick = (key, fits) => {
    const v = colors?.[key]
    return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) && fits(light(v)) ? v.toLowerCase() : DEFAULTS[key]
  }
  const prussian = pick('prussian', (l) => l < 0.06)
  const vermilion = pick('vermilion', (l) => l > 0.06 && l < 0.45)
  const naples = pick('naples', (l) => l > 0.4)
  const celadon = pick('celadon', (l) => l > 0.4)
  const cobalt = mix(prussian, '#4d9be0', 0.42)
  const linen = '#f8f6ec'
  return {
    prussian,
    vermilion,
    naples,
    celadon,
    PRU: [prussian, cobalt],
    DEEP: [mix(prussian, '#04090f', 0.42), prussian],
    MID: [cobalt, mix(cobalt, celadon, 0.5)],
    VER: [vermilion, mix(vermilion, '#ffb48c', 0.34)],
    RUST: [mix(vermilion, '#2a0a04', 0.4), vermilion],
    NAP: [naples, mix(naples, linen, 0.5)],
    OCHRE: [mix(naples, '#9a5a12', 0.42), naples],
    CEL: [mix(celadon, prussian, 0.08), mix(celadon, linen, 0.5)],
    SAGE: [mix(celadon, prussian, 0.42), mix(celadon, prussian, 0.12)],
    LINEN: [linen, '#e6e4d8'],
    INKS: [INK, mix(INK, prussian, 0.5)],
  }
}

// What the visitor can load the brush with. Each brush carries two tones.
export const brushes = (P) => [
  { id: 'naples', name: 'Naples yellow', c: P.NAP },
  { id: 'vermilion', name: 'Vermilion', c: P.VER },
  { id: 'celadon', name: 'Celadon', c: P.CEL },
  { id: 'prussian', name: 'Prussian blue', c: P.PRU },
]
