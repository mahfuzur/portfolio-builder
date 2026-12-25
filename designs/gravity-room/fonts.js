// Anton letters the bolted name and the blocks, Lexend prints on the wall.
// Scripts these two do not have are set in the heaviest face of the visitor's own system, as the brief asks.
import { Anton, Lexend } from 'next/font/google'

// no stand-in font: it would bring letters of its own and win over the heavy system face
const anton = Anton({ subsets: ['latin', 'latin-ext'], weight: '400', adjustFontFallback: false, variable: '--gr-anton' })
const lexend = Lexend({ subsets: ['latin'], adjustFontFallback: false, variable: '--gr-lexend' })

export const fonts = [anton, lexend].map((f) => f.variable).join(' ')
export const BLOCK = anton.style.fontFamily
export const TEXT = lexend.style.fontFamily
export const HEAVY = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "PingFang SC", "Hiragino Sans", "Microsoft YaHei", sans-serif'
