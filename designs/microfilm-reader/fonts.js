// Old Standard TT for what was printed, Cutive Mono for what was typed, Barlow Condensed for what is engraved.
// The Noto faces carry the scripts those lack. They are not preloaded: a browser fetches one only when
// its letters are on the page.
import {
  Barlow_Condensed,
  Cutive_Mono,
  Noto_Naskh_Arabic,
  Noto_Serif,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
  Old_Standard_TT,
} from 'next/font/google'

const printed = Old_Standard_TT({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], style: ['normal', 'italic'], variable: '--mr-printed', adjustFontFallback: false })
const typed = Cutive_Mono({ subsets: ['latin', 'latin-ext'], weight: '400', variable: '--mr-typed', adjustFontFallback: false })
const engraved = Barlow_Condensed({ subsets: ['latin', 'latin-ext'], weight: ['500', '600'], variable: '--mr-engraved', adjustFontFallback: false })
const noto = Noto_Serif({ weight: ['400', '900'], preload: false, variable: '--mr-noto', adjustFontFallback: false })
const arabic = Noto_Naskh_Arabic({ weight: ['400', '700'], preload: false, variable: '--mr-arabic', adjustFontFallback: false })
const hebrew = Noto_Serif_Hebrew({ weight: ['400', '900'], preload: false, variable: '--mr-hebrew', adjustFontFallback: false })
const devanagari = Noto_Serif_Devanagari({ weight: ['400', '900'], preload: false, variable: '--mr-devanagari', adjustFontFallback: false })
const bengali = Noto_Serif_Bengali({ weight: ['400', '900'], preload: false, variable: '--mr-bengali', adjustFontFallback: false })

export const fonts = [printed, typed, engraved, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
