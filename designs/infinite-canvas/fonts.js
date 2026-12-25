// Onest is everything lettered on the board and its cards, Caveat is the marker pen: arrow labels and margin notes.
// No metric-matched fallbacks: they are built on Arial, which would take other scripts before the visitor's own faces could.
import { Caveat, Onest } from 'next/font/google'

const onest = Onest({ subsets: ['latin', 'latin-ext', 'cyrillic'], adjustFontFallback: false, variable: '--ic-onest' })
const caveat = Caveat({ subsets: ['latin', 'latin-ext', 'cyrillic'], adjustFontFallback: false, variable: '--ic-caveat' })

export const fontVars = `${onest.variable} ${caveat.variable}`
