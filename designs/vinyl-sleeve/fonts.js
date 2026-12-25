// Young Serif sets the name, the album title and the track names, Work Sans the liner notes, Space Mono the
// catalogue number and the track lengths. The Noto faces take over for scripts these lack; they are not
// preloaded, so a browser fetches one only when its letters are on the sleeve. The usual size-matched
// stand-ins are off: they would answer for those scripts before Noto could.
import {
  Noto_Naskh_Arabic,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
  Space_Mono,
  Work_Sans,
  Young_Serif,
} from 'next/font/google'

const title = Young_Serif({ subsets: ['latin', 'latin-ext'], weight: '400', adjustFontFallback: false, variable: '--vs-title' })
const notes = Work_Sans({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--vs-notes' })
const mono = Space_Mono({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], adjustFontFallback: false, variable: '--vs-mono' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--vs-arabic' })
const bengali = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--vs-bengali' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--vs-devanagari' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--vs-hebrew' })

export const fontVars = [title, notes, mono, arabic, bengali, devanagari, hebrew].map((f) => f.variable).join(' ')
