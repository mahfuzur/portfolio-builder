// Lexend letters the paper and Source Sans 3 is for reading. The other faces are geometric sans for
// scripts Lexend lacks: Readex Pro is Lexend drawn on into Arabic, Manrope has Cyrillic and Greek,
// Rubik Hebrew, Poppins Devanagari. They are not preloaded, so a browser fetches one only when its
// letters are on the page. No metric-matched fallbacks: those are built on Arial, which would take
// the other scripts first.
import { Lexend, Manrope, Poppins, Readex_Pro, Rubik, Source_Sans_3 } from 'next/font/google'

const lexend = Lexend({ subsets: ['latin'], adjustFontFallback: false, variable: '--ps-lexend' })
const source = Source_Sans_3({ subsets: ['latin'], adjustFontFallback: false, variable: '--ps-source' })
const arabic = Readex_Pro({ preload: false, adjustFontFallback: false, variable: '--ps-arabic' })
const greek = Manrope({ preload: false, adjustFontFallback: false, variable: '--ps-greek' })
const hebrew = Rubik({ preload: false, adjustFontFallback: false, variable: '--ps-hebrew' })
const nagari = Poppins({ weight: '500', preload: false, adjustFontFallback: false, variable: '--ps-nagari' })

export const fontVars = [lexend, source, arabic, greek, hebrew, nagari].map((f) => f.variable).join(' ')
