// The faces the book is set in. The Noto faces carry the scripts the first three lack;
// they are not preloaded, so a browser fetches one only when its letters are on the page.
import {
  Bowlby_One,
  Libre_Baskerville,
  Noto_Naskh_Arabic,
  Noto_Sans,
  Noto_Sans_Arabic,
  Noto_Sans_Hebrew,
  Noto_Serif,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
  Oswald,
} from 'next/font/google'

const title = Bowlby_One({ subsets: ['latin'], weight: '400', variable: '--pp-title' })
const text = Libre_Baskerville({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], style: ['normal', 'italic'], variable: '--pp-text' })
const blurb = Oswald({ subsets: ['latin', 'latin-ext'], weight: 'variable', variable: '--pp-blurb' })
const serif = Noto_Serif({ weight: ['400', '700'], preload: false, variable: '--pp-noto' })
const arabic = Noto_Naskh_Arabic({ weight: ['400', '700'], preload: false, variable: '--pp-arabic' })
const hebrew = Noto_Serif_Hebrew({ weight: ['400', '700'], preload: false, variable: '--pp-hebrew' })
const devanagari = Noto_Serif_Devanagari({ weight: ['400', '700'], preload: false, variable: '--pp-devanagari' })
const bengali = Noto_Serif_Bengali({ weight: ['400', '700'], preload: false, variable: '--pp-bengali' })
const black = Noto_Sans({ weight: '900', preload: false, variable: '--pp-black' })
const blackArabic = Noto_Sans_Arabic({ weight: '900', preload: false, variable: '--pp-black-arabic' })
const blackHebrew = Noto_Sans_Hebrew({ weight: '900', preload: false, variable: '--pp-black-hebrew' })

export const fontVars = [title, text, blurb, serif, arabic, hebrew, devanagari, bengali, black, blackArabic, blackHebrew].map((f) => f.variable).join(' ')
