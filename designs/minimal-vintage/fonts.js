// Libre Caslon Text sets the titles, Karla the descriptions and Cutive Mono everything typed.
// The Noto faces are the book serifs for other scripts. They are not preloaded, so a browser
// fetches one only when its letters are on the page.
import {
  Cutive_Mono,
  Karla,
  Libre_Caslon_Text,
  Noto_Naskh_Arabic,
  Noto_Serif,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
} from 'next/font/google'

const caslon = Libre_Caslon_Text({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--mv-caslon' })
const karla = Karla({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--mv-karla' })
const cutive = Cutive_Mono({ subsets: ['latin'], weight: '400', variable: '--mv-cutive' })
const serif = Noto_Serif({ preload: false, weight: '400', style: ['normal', 'italic'], variable: '--mv-serif' })
const arabic = Noto_Naskh_Arabic({ preload: false, variable: '--mv-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, variable: '--mv-hebrew' })
const devanagari = Noto_Serif_Devanagari({ preload: false, variable: '--mv-devanagari' })
const bengali = Noto_Serif_Bengali({ preload: false, variable: '--mv-bengali' })

export const fontVars = [caslon, karla, cutive, serif, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
