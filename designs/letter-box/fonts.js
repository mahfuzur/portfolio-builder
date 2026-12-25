// The three faces of the post, and Noto faces for the scripts they lack. The Noto faces are not
// preloaded, so a browser fetches one only when its letters are on the page. No metric-matched
// fallbacks: those are built on Arial and Times, which would take other scripts before Noto could.
import {
  EB_Garamond,
  Fjalla_One,
  Noto_Naskh_Arabic,
  Noto_Serif,
  Noto_Serif_Hebrew,
  Shadows_Into_Light_Two,
} from 'next/font/google'

const letter = EB_Garamond({ subsets: ['latin'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--lb-letter' })
const hand = Shadows_Into_Light_Two({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--lb-hand' })
const post = Fjalla_One({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--lb-post' })
const serif = Noto_Serif({ weight: '400', style: 'italic', preload: false, adjustFontFallback: false, variable: '--lb-serif' })
const arabic = Noto_Naskh_Arabic({ weight: '400', preload: false, adjustFontFallback: false, variable: '--lb-arabic' })
const hebrew = Noto_Serif_Hebrew({ weight: '400', preload: false, adjustFontFallback: false, variable: '--lb-hebrew' })

export const fontVars = [letter, hand, post, serif, arabic, hebrew].map((f) => f.variable).join(' ')
