// The three faces the paper is set in, and the Noto faces that carry the scripts those three lack.
// The Noto faces are not preloaded: a browser fetches one only when its letters are on the page.
// The first three have no metric fallback, which would answer for a missing letter before Noto could.
import {
  Barlow_Condensed,
  Noto_Naskh_Arabic,
  Noto_Sans,
  Noto_Sans_Arabic,
  Noto_Sans_Bengali,
  Noto_Sans_Hebrew,
  Noto_Serif,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
  Source_Serif_4,
  Spline_Sans_Mono,
} from 'next/font/google'

const serif = Source_Serif_4({ subsets: ['latin'], style: ['normal', 'italic'], axes: ['opsz'], adjustFontFallback: false, variable: '--sf-source' })
const table = Barlow_Condensed({ subsets: ['latin'], weight: ['500', '600'], adjustFontFallback: false, variable: '--sf-barlow' })
const figure = Spline_Sans_Mono({ subsets: ['latin'], adjustFontFallback: false, variable: '--sf-spline' })

const notoSerif = Noto_Serif({ preload: false, adjustFontFallback: false, variable: '--sf-noto-serif' })
const naskh = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--sf-serif-arabic' })
const hebrewSerif = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--sf-serif-hebrew' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--sf-serif-devanagari' })
const bengaliSerif = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--sf-serif-bengali' })

// these have a width axis, so the tables stay condensed in other scripts too
const notoSans = Noto_Sans({ preload: false, adjustFontFallback: false, axes: ['wdth'], variable: '--sf-noto-sans' })
const arabicSans = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, axes: ['wdth'], variable: '--sf-sans-arabic' })
const hebrewSans = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, axes: ['wdth'], variable: '--sf-sans-hebrew' })
const bengaliSans = Noto_Sans_Bengali({ preload: false, adjustFontFallback: false, axes: ['wdth'], variable: '--sf-sans-bengali' })

export const fontVars = [serif, table, figure, notoSerif, naskh, hebrewSerif, devanagari, bengaliSerif, notoSans, arabicSans, hebrewSans, bengaliSans]
  .map((f) => f.variable)
  .join(' ')
