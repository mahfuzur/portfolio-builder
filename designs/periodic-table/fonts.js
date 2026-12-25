// Sora: symbols and names. Inconsolata: numbers and property lines. Bitter: everything longer than a line.
import { Bitter, Inconsolata, Sora } from 'next/font/google'

const sora = Sora({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--pt-sora' })
const mono = Inconsolata({ subsets: ['latin', 'latin-ext'], variable: '--pt-mono', fallback: ['ui-monospace', 'monospace'] })
const bitter = Bitter({ subsets: ['latin', 'latin-ext', 'cyrillic'], adjustFontFallback: false, variable: '--pt-bitter' })

export const fonts = [sora, mono, bitter].map((f) => f.variable).join(' ')
