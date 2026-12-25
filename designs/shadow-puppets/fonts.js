// Stardos Stencil for what is pierced through the card, Gentium Book Plus for what is written on it. The Noto
// faces stand in for scripts those lack; the browser fetches one only when the page has a letter that needs it.
import { Gentium_Book_Plus, Noto_Naskh_Arabic, Noto_Serif_Bengali, Noto_Serif_Devanagari, Noto_Serif_Hebrew, Stardos_Stencil } from 'next/font/google'

const stencil = Stardos_Stencil({ subsets: ['latin'], weight: ['400', '700'], variable: '--sp-stencil' })
const text = Gentium_Book_Plus({ subsets: ['latin'], weight: ['400', '700'], variable: '--sp-text' })
const arabic = Noto_Naskh_Arabic({ weight: '400', preload: false, variable: '--sp-arabic' })
const hebrew = Noto_Serif_Hebrew({ weight: '400', preload: false, variable: '--sp-hebrew' })
const devanagari = Noto_Serif_Devanagari({ weight: '400', preload: false, variable: '--sp-devanagari' })
const bengali = Noto_Serif_Bengali({ weight: '400', preload: false, variable: '--sp-bengali' })

export const fonts = [stencil, text, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
