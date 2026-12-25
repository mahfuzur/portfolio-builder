// Inter Tight is the one typeface. Noto Sans stands in for the scripts it lacks, at the same two weights.
// The Noto files are not preloaded, so a browser fetches one only when its letters are on the page.
// The automatic fallback is off everywhere: it is a local Arial, which would answer for Arabic and Hebrew before Noto could.
import {
  Inter_Tight,
  Noto_Sans,
  Noto_Sans_Arabic,
  Noto_Sans_Armenian,
  Noto_Sans_Bengali,
  Noto_Sans_Ethiopic,
  Noto_Sans_Georgian,
  Noto_Sans_Gujarati,
  Noto_Sans_Gurmukhi,
  Noto_Sans_Hebrew,
  Noto_Sans_Kannada,
  Noto_Sans_Khmer,
  Noto_Sans_Malayalam,
  Noto_Sans_Sinhala,
  Noto_Sans_Tamil,
  Noto_Sans_Telugu,
  Noto_Sans_Thai,
} from 'next/font/google'

const inter = Inter_Tight({ subsets: ['latin'], adjustFontFallback: false, variable: '--sg-inter' })
const noto = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--sg-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--sg-arabic' })
const armenian = Noto_Sans_Armenian({ preload: false, adjustFontFallback: false, variable: '--sg-armenian' })
const bengali = Noto_Sans_Bengali({ preload: false, adjustFontFallback: false, variable: '--sg-bengali' })
const ethiopic = Noto_Sans_Ethiopic({ preload: false, adjustFontFallback: false, variable: '--sg-ethiopic' })
const georgian = Noto_Sans_Georgian({ preload: false, adjustFontFallback: false, variable: '--sg-georgian' })
const gujarati = Noto_Sans_Gujarati({ preload: false, adjustFontFallback: false, variable: '--sg-gujarati' })
const gurmukhi = Noto_Sans_Gurmukhi({ preload: false, adjustFontFallback: false, variable: '--sg-gurmukhi' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--sg-hebrew' })
const kannada = Noto_Sans_Kannada({ preload: false, adjustFontFallback: false, variable: '--sg-kannada' })
const khmer = Noto_Sans_Khmer({ preload: false, adjustFontFallback: false, variable: '--sg-khmer' })
const malayalam = Noto_Sans_Malayalam({ preload: false, adjustFontFallback: false, variable: '--sg-malayalam' })
const sinhala = Noto_Sans_Sinhala({ preload: false, adjustFontFallback: false, variable: '--sg-sinhala' })
const tamil = Noto_Sans_Tamil({ preload: false, adjustFontFallback: false, variable: '--sg-tamil' })
const telugu = Noto_Sans_Telugu({ preload: false, adjustFontFallback: false, variable: '--sg-telugu' })
const thai = Noto_Sans_Thai({ preload: false, adjustFontFallback: false, variable: '--sg-thai' })

export const fontVars = [inter, noto, arabic, armenian, bengali, ethiopic, georgian, gujarati, gurmukhi, hebrew, kannada, khmer, malayalam, sinhala, tamil, telugu, thai]
  .map((f) => f.variable)
  .join(' ')
