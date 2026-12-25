// Old Standard TT for the plate titles, figure numbers and labels, Gentium Book Plus for the captions.
// The Noto faces stand in for scripts those two lack; the browser fetches one only when the page needs its letters.
import { Gentium_Book_Plus, Noto_Naskh_Arabic, Noto_Serif, Noto_Serif_Bengali, Noto_Serif_Devanagari, Noto_Serif_Hebrew, Old_Standard_TT } from 'next/font/google'

const plate = Old_Standard_TT({ subsets: ['latin'], weight: ['400', '700'], style: ['normal', 'italic'], variable: '--aa-plate' })
const text = Gentium_Book_Plus({ subsets: ['latin'], weight: ['400', '700'], variable: '--aa-text' })
const noto = Noto_Serif({ weight: '400', preload: false, adjustFontFallback: false, variable: '--aa-noto' })
const arabic = Noto_Naskh_Arabic({ weight: '400', preload: false, adjustFontFallback: false, variable: '--aa-arabic' })
const hebrew = Noto_Serif_Hebrew({ weight: '400', preload: false, adjustFontFallback: false, variable: '--aa-hebrew' })
const devanagari = Noto_Serif_Devanagari({ weight: '400', preload: false, adjustFontFallback: false, variable: '--aa-devanagari' })
const bengali = Noto_Serif_Bengali({ weight: '400', preload: false, adjustFontFallback: false, variable: '--aa-bengali' })

export const fonts = [plate, text, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
