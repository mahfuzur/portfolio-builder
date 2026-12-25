// Old Standard TT sets the printed form, Spectral the annotations, and Noto Sans Symbols 2 the small
// pieces in the notation. The other Noto faces take over for scripts these lack. They are not
// preloaded, so a browser fetches one only when its letters are on the sheet. The usual
// size-matched stand-ins are off: they would answer for those scripts before Noto could.
import {
  Noto_Naskh_Arabic,
  Noto_Sans_Symbols_2,
  Noto_Serif,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
  Old_Standard_TT,
  Spectral,
} from 'next/font/google'

const old = Old_Standard_TT({ subsets: ['latin'], adjustFontFallback: false, weight: ['400', '700'], style: ['normal', 'italic'], variable: '--cr-old' })
const text = Spectral({ subsets: ['latin'], adjustFontFallback: false, weight: ['400', '600'], style: ['normal', 'italic'], variable: '--cr-text' })
const figures = Noto_Sans_Symbols_2({ weight: '400', preload: false, adjustFontFallback: false, variable: '--cr-figures' })
const noto = Noto_Serif({ style: ['normal', 'italic'], preload: false, adjustFontFallback: false, variable: '--cr-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--cr-arabic' })
const bengali = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--cr-bengali' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--cr-devanagari' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--cr-hebrew' })

export const fontVars = [old, text, figures, noto, arabic, bengali, devanagari, hebrew].map((f) => f.variable).join(' ')
