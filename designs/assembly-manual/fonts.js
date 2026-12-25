// Archivo Black for the name and the numerals, Atkinson Hyperlegible for captions, DM Mono for letters and
// counts. Noto Sans writes the scripts those three lack; its files are fetched only when their letters appear.
// next/font's own stand-ins are off: they are cut from Arial, which would take those scripts before Noto does.
import { Archivo_Black, Atkinson_Hyperlegible, DM_Mono, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Hebrew } from 'next/font/google'

const heavy = Archivo_Black({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--am-heavy' })
const body = Atkinson_Hyperlegible({ subsets: ['latin'], weight: ['400', '700'], adjustFontFallback: false, variable: '--am-body' })
const mono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'], adjustFontFallback: false, variable: '--am-mono' })
const noto = Noto_Sans({ weight: ['400', '700', '900'], preload: false, adjustFontFallback: false, variable: '--am-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '700', '900'], preload: false, adjustFontFallback: false, variable: '--am-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '700', '900'], preload: false, adjustFontFallback: false, variable: '--am-hebrew' })
const bengali = Noto_Sans_Bengali({ weight: ['400', '700', '900'], preload: false, adjustFontFallback: false, variable: '--am-bengali' })
const devanagari = Noto_Sans_Devanagari({ weight: ['400', '700', '900'], preload: false, adjustFontFallback: false, variable: '--am-devanagari' })

export const fonts = [heavy, body, mono, noto, arabic, hebrew, bengali, devanagari].map((f) => f.variable).join(' ')
