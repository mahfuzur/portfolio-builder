// The brief's colours, any of which design.json may replace.
const HEX = /^#[0-9a-f]{6}$/i
const DEFAULTS = { cream: '#f4ead5', teal: '#23867a', coral: '#de6a4a', mustard: '#e6bd5a', navy: '#21404f', rug: '#1b3440' }

export function palette(chosen) {
  const raw = { ...DEFAULTS }
  for (const k of Object.keys(DEFAULTS)) if (HEX.test(chosen?.[k] || '')) raw[k] = chosen[k]
  return { raw, vars: Object.fromEntries(Object.entries(raw).map(([k, v]) => [`--${k}`, v])) }
}
