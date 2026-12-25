// Bricolage Grotesque for the name, headings and the run of skills; DM Mono for everything small.
// The Noto faces carry the scripts those two lack. They are not preloaded, so a browser fetches one only when its letters are on the page.
import { Bricolage_Grotesque, DM_Mono, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Hebrew } from 'next/font/google'

const display = Bricolage_Grotesque({ subsets: ['latin'], axes: ['opsz'], adjustFontFallback: false, variable: '--cp-display' })
const mono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'], adjustFontFallback: false, variable: '--cp-mono' })
const noto = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--cp-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--cp-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--cp-hebrew' })
const devanagari = Noto_Sans_Devanagari({ preload: false, adjustFontFallback: false, variable: '--cp-devanagari' })
const bengali = Noto_Sans_Bengali({ preload: false, adjustFontFallback: false, variable: '--cp-bengali' })

export const FONTS = [display, mono, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
