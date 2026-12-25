// Saira Stencil (the family that replaced Saira Stencil One) paints the section words, Patrick Hand writes on tape, tags and tickets, Barlow prints
// the dockets. The Noto faces take over for scripts those three lack; none of them is preloaded, so a
// browser fetches one only when its letters are on the wall.
import {
  Barlow,
  Noto_Sans,
  Noto_Sans_Arabic,
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
  Noto_Sans_Hebrew,
  Noto_Sans_Thai,
  Patrick_Hand,
  Saira_Stencil,
} from 'next/font/google'

const stencil = Saira_Stencil({ subsets: ['latin'], weight: '800', adjustFontFallback: false, variable: '--tp-stencil' })
const hand = Patrick_Hand({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--tp-hand' })
const print = Barlow({ subsets: ['latin'], weight: ['400', '600', '700'], adjustFontFallback: false, variable: '--tp-print' })
const noto = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--tp-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--tp-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--tp-hebrew' })
const devanagari = Noto_Sans_Devanagari({ preload: false, adjustFontFallback: false, variable: '--tp-devanagari' })
const bengali = Noto_Sans_Bengali({ preload: false, adjustFontFallback: false, variable: '--tp-bengali' })
const thai = Noto_Sans_Thai({ preload: false, adjustFontFallback: false, variable: '--tp-thai' })

export const fonts = [stencil, hand, print, noto, arabic, hebrew, devanagari, bengali, thai].map((f) => f.variable).join(' ')
