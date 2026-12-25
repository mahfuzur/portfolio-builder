// Alegreya Sans SC prints the form, Patrick Hand is the pencil, Alegreya sets the notes. The Noto faces carry
// the scripts Patrick Hand lacks; they are not preloaded, so a browser fetches one only when its letters are on
// the page. No metric-matched fallbacks: those are built on Arial or Times, which would take the other scripts
// before Noto could.
import { Alegreya, Alegreya_Sans_SC, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Hebrew, Patrick_Hand } from 'next/font/google'

const print = Alegreya_Sans_SC({ subsets: ['latin'], weight: ['500', '700', '800'], adjustFontFallback: false, variable: '--cs-print' })
const pencil = Patrick_Hand({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--cs-pencil' })
const notes = Alegreya({ subsets: ['latin'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--cs-notes' })
const noto = Noto_Sans({ subsets: ['latin'], preload: false, adjustFontFallback: false, variable: '--cs-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--cs-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--cs-hebrew' })
const bengali = Noto_Sans_Bengali({ preload: false, adjustFontFallback: false, variable: '--cs-bengali' })
const devanagari = Noto_Sans_Devanagari({ preload: false, adjustFontFallback: false, variable: '--cs-devanagari' })

export const fontVars = [print, pencil, notes, noto, arabic, hebrew, bengali, devanagari].map((f) => f.variable).join(' ')
