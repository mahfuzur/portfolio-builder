// Outfit sets the name and every title, Hanken Grotesk the synopses and labels.
// Neither has Arabic or Hebrew letters: the two Noto faces stand in at the same weights, and a browser
// fetches one only when its letters are on the page. Other scripts fall to the reader's own fonts.
// No metric-matched stand-ins: those are built on Arial, which would take the other scripts before Noto could.
import { Hanken_Grotesk, Noto_Sans_Arabic, Noto_Sans_Hebrew, Outfit } from 'next/font/google'

const title = Outfit({ subsets: ['latin'], weight: '700', adjustFontFallback: false, variable: '--sr-title' })
const text = Hanken_Grotesk({ subsets: ['latin'], weight: ['400', '600'], adjustFontFallback: false, variable: '--sr-text' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--sr-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--sr-hebrew' })

export const fontVars = [title, text, arabic, hebrew].map((f) => f.variable).join(' ')
