// EB Garamond italic for names and titles, Cutive Mono for everything typed, Patrick Hand for the pencil.
// The Noto faces stand in for scripts those three lack. They are not preloaded, so a browser fetches
// one only when its letters are on a sheet.
import {
  Cutive_Mono,
  EB_Garamond,
  Noto_Naskh_Arabic,
  Noto_Serif,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
  Patrick_Hand,
} from 'next/font/google'

const name = EB_Garamond({ subsets: ['latin'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--hb-name' })
const typed = Cutive_Mono({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--hb-typed' })
const pencil = Patrick_Hand({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--hb-pencil' })
const serif = Noto_Serif({ preload: false, weight: '400', style: ['normal', 'italic'], variable: '--hb-serif' })
const arabic = Noto_Naskh_Arabic({ preload: false, variable: '--hb-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, variable: '--hb-hebrew' })
const devanagari = Noto_Serif_Devanagari({ preload: false, variable: '--hb-devanagari' })
const bengali = Noto_Serif_Bengali({ preload: false, variable: '--hb-bengali' })

export const fonts = [name, typed, pencil, serif, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
