// Encode Sans Condensed sets the ads and the name, Chivo the category bars and the rest of the display ad.
// The Noto faces carry the scripts those two lack. They are not preloaded, so a browser fetches one only
// when its letters are on the page. The size-matched Arial that Next would put behind the first two is
// left out, because it would catch those letters first.
import {
  Chivo,
  Encode_Sans_Condensed,
  Noto_Sans,
  Noto_Sans_Arabic,
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
  Noto_Sans_Hebrew,
} from 'next/font/google'

const ads = Encode_Sans_Condensed({ subsets: ['latin'], weight: ['400', '600', '800', '900'], adjustFontFallback: false, variable: '--ca-ads' })
const heavy = Chivo({ subsets: ['latin'], weight: ['400', '900'], adjustFontFallback: false, variable: '--ca-heavy' })
const noto = Noto_Sans({ weight: ['400', '800'], preload: false, adjustFontFallback: false, variable: '--ca-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '800'], preload: false, adjustFontFallback: false, variable: '--ca-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '800'], preload: false, adjustFontFallback: false, variable: '--ca-hebrew' })
const devanagari = Noto_Sans_Devanagari({ weight: ['400', '800'], preload: false, adjustFontFallback: false, variable: '--ca-devanagari' })
const bengali = Noto_Sans_Bengali({ weight: ['400', '800'], preload: false, adjustFontFallback: false, variable: '--ca-bengali' })

export const fonts = [ads, heavy, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
