// Kalam is the pen, Literata the running text, Courier Prime the printed slips and page numbers.
// The Noto faces carry Arabic and Hebrew, which those three lack; they are not preloaded, so a browser
// fetches one only when its letters are on the page. No metric-matched fallbacks: those are built on
// Times or Arial, which would take the other scripts before Noto could.
import { Courier_Prime, Kalam, Literata, Noto_Naskh_Arabic, Noto_Serif_Hebrew } from 'next/font/google'

const pen = Kalam({ subsets: ['latin'], weight: ['400', '700'], adjustFontFallback: false, variable: '--ln-pen' })
const text = Literata({ subsets: ['latin'], style: ['normal', 'italic'], axes: ['opsz'], adjustFontFallback: false, variable: '--ln-text' })
const print = Courier_Prime({ subsets: ['latin'], weight: ['400', '700'], adjustFontFallback: false, variable: '--ln-print' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--ln-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--ln-hebrew' })

export const fontVars = [pen, text, print, arabic, hebrew].map((f) => f.variable).join(' ')
