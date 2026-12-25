// Italiana is for the name and the phase names, Manrope for everything that is read.
// The size-matched stand-ins are off: they are built on Arial, which would answer for other
// scripts before the visitor's own system faces could.
import { Italiana, Manrope } from 'next/font/google'

const display = Italiana({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--mp-display' })
const text = Manrope({ subsets: ['latin'], adjustFontFallback: false, variable: '--mp-text' })

export const fonts = `${display.variable} ${text.variable}`
