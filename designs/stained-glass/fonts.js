// Almendra for the name and the titles, Source Serif 4 for the inscriptions. Both know Latin letters only here, so every
// other script falls to the Noto serifs, which a browser fetches only when their letters are on the page. The adjusted
// fallbacks are off, or they would catch those letters first.
import {
  Almendra,
  Noto_Naskh_Arabic,
  Noto_Serif,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
  Noto_Serif_SC,
  Source_Serif_4,
} from 'next/font/google'

const almendra = Almendra({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], adjustFontFallback: false, variable: '--sg-almendra' })
const source = Source_Serif_4({ subsets: ['latin'], style: ['normal', 'italic'], axes: ['opsz'], adjustFontFallback: false, variable: '--sg-source' })
const noto = Noto_Serif({ weight: '400', style: ['normal', 'italic'], preload: false, adjustFontFallback: false, variable: '--sg-noto' })
const arabic = Noto_Naskh_Arabic({ weight: '400', preload: false, adjustFontFallback: false, variable: '--sg-arabic' })
const hebrew = Noto_Serif_Hebrew({ weight: '400', preload: false, adjustFontFallback: false, variable: '--sg-hebrew' })
const devanagari = Noto_Serif_Devanagari({ weight: '400', preload: false, adjustFontFallback: false, variable: '--sg-devanagari' })
const bengali = Noto_Serif_Bengali({ weight: '400', preload: false, adjustFontFallback: false, variable: '--sg-bengali' })
const chinese = Noto_Serif_SC({ weight: '500', preload: false, variable: '--sg-chinese', adjustFontFallback: false })

export const fonts = [almendra, source, noto, arabic, hebrew, devanagari, bengali, chinese].map((f) => f.variable).join(' ')
