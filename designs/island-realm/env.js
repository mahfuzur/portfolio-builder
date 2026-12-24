// Light and weather, early morning (0) to night (7). A place says which hour it
// stands in (see places.js) and the walk blends from one to the next.
// night drives lamps, windows, stars and the lighthouse beam.
export const TIMES = [
  { sunAz: 104, sunEl: 27, sun: '#ffdcae', sunI: 3.1, top: '#8cc0cf', hor: '#f1f0e0', hemiS: '#cfe6ea', hemiG: '#8d8458', hemiI: 1.35, deep: '#3f98a2', shallow: '#9fdcc8', night: 0, glow: 0.7 },
  { sunAz: 74, sunEl: 36, sun: '#ffe6c2', sunI: 3.2, top: '#6fb0c8', hor: '#e8ecdd', hemiS: '#cfe8ee', hemiG: '#8d8458', hemiI: 1.35, deep: '#2a7f90', shallow: '#93d6c2', night: 0, glow: 0.5 },
  { sunAz: -22, sunEl: 48, sun: '#fff0d8', sunI: 3.2, top: '#5fa6c6', hor: '#e2e8da', hemiS: '#d2ebf2', hemiG: '#8d8458', hemiI: 1.35, deep: '#24788e', shallow: '#8ed4c6', night: 0, glow: 0.3 },
  { sunAz: 6, sunEl: 40, sun: '#fff0d6', sunI: 3.1, top: '#6aa3bd', hor: '#dfe6dc', hemiS: '#cfe6ee', hemiG: '#7f7c5a', hemiI: 1.3, deep: '#246f86', shallow: '#86c9c0', night: 0, glow: 0.3 },
  { sunAz: -62, sunEl: 25, sun: '#ffd49a', sunI: 3.1, top: '#7a9fb6', hor: '#f4d9ae', hemiS: '#cfdde6', hemiG: '#8a7650', hemiI: 1.15, deep: '#2a6c80', shallow: '#8cc0b4', night: 0.05, glow: 0.8 },
  { sunAz: -72, sunEl: 13, sun: '#ffa865', sunI: 3.0, top: '#7d86ac', hor: '#f6b98a', hemiS: '#b9b8d2', hemiG: '#7f5f52', hemiI: 0.95, deep: '#2d5570', shallow: '#8fa5a4', night: 0.5, glow: 1 },
  { sunAz: 70, sunEl: 34, sun: '#a9b9f0', sunI: 1.1, top: '#16264a', hor: '#5b7089', hemiS: '#6680ae', hemiG: '#38384a', hemiI: 1.0, deep: '#17344f', shallow: '#4c7488', night: 0.95, glow: 0.35, moon: true },
  { sunAz: 40, sunEl: 38, sun: '#a6b8f4', sunI: 1.1, top: '#121a3a', hor: '#4d5d78', hemiS: '#5d74a4', hemiG: '#34344a', hemiI: 1.0, deep: '#122a45', shallow: '#3c5f78', night: 1, glow: 0.9, moon: true },
]
