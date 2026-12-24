// EB Garamond sets the entries and Jost the labels. The Noto faces carry other scripts; they are
// not preloaded, so a browser fetches one only when its letters are on the page.
import { EB_Garamond, Jost, Noto_Naskh_Arabic, Noto_Serif_Bengali, Noto_Serif_Devanagari, Noto_Serif_Hebrew } from 'next/font/google'

const text = EB_Garamond({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--ee-garamond' })
const label = Jost({ subsets: ['latin'], variable: '--ee-jost' })
const arabic = Noto_Naskh_Arabic({ preload: false, variable: '--ee-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, variable: '--ee-hebrew' })
const devanagari = Noto_Serif_Devanagari({ preload: false, variable: '--ee-devanagari' })
const bengali = Noto_Serif_Bengali({ preload: false, variable: '--ee-bengali' })

export const fontVars = [text, label, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
