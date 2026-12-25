import { mix } from './palette'

// four steps of daylight: sky, sun colour and strength, fill, how low the sun stands
export const DAY = [
  { sky: 0, tint: '#ffffff', sun: '#fff6e4', power: 2.1, fill: 1.55, low: 1.25 },
  { sky: 0.6, tint: '#a5d6f4', sun: '#fff1d0', power: 2.3, fill: 1.5, low: 1.5 },
  { sky: 0.8, tint: '#fbd3ae', sun: '#ffcf96', power: 2.4, fill: 1.3, low: 0.85 },
  { sky: 0.62, tint: '#6f7fb0', sun: '#c3c8f2', power: 1.5, fill: 1.5, low: 0.9 },
]
export const skyOf = (sky, step) => mix(sky, DAY[step].tint, DAY[step].sky)
