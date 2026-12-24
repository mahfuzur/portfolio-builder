// Literata and Libre Franklin set everything they have letters for. The Noto faces carry other
// scripts; they are not preloaded, so a browser fetches one only when its letters are on the page.
import { Libre_Franklin, Literata, Noto_Naskh_Arabic, Noto_Serif_Bengali, Noto_Serif_Devanagari, Noto_Serif_Hebrew } from 'next/font/google'

const text = Literata({ subsets: ['latin'], style: ['normal', 'italic'], axes: ['opsz'], variable: '--rr-literata' })
const label = Libre_Franklin({ subsets: ['latin'], variable: '--rr-franklin' })
const arabic = Noto_Naskh_Arabic({ preload: false, variable: '--rr-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, variable: '--rr-hebrew' })
const devanagari = Noto_Serif_Devanagari({ preload: false, variable: '--rr-devanagari' })
const bengali = Noto_Serif_Bengali({ preload: false, variable: '--rr-bengali' })

export const fontVars = [text, label, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
