// Lexend for the name and headings, Figtree for reading. The Noto faces are for scripts those two
// lack; they are not preloaded, so a browser fetches one only when its letters are on the page.
// No metric-matched fallbacks: those are built on Arial, which would take the other scripts first.
import { Figtree, Lexend, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Hebrew } from 'next/font/google'

const lexend = Lexend({ subsets: ['latin'], adjustFontFallback: false, variable: '--ia-lexend' })
const figtree = Figtree({ subsets: ['latin'], adjustFontFallback: false, variable: '--ia-figtree' })
const sans = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--ia-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--ia-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--ia-hebrew' })
const nagari = Noto_Sans_Devanagari({ preload: false, adjustFontFallback: false, variable: '--ia-nagari' })
const bangla = Noto_Sans_Bengali({ preload: false, adjustFontFallback: false, variable: '--ia-bangla' })

const all = [lexend, figtree, sans, arabic, hebrew, nagari, bangla]
export const fontVars = all.map((f) => f.variable).join(' ')
// for the lettering drawn on the door plate
export const plateFont = [lexend, sans, arabic, hebrew, nagari, bangla].map((f) => f.style.fontFamily).join(', ') + ', sans-serif'
