import { Figtree, Marcellus } from 'next/font/google'

// Lettering fired onto the tiles, and a plain face for reading.
const letters = Marcellus({ subsets: ['latin', 'latin-ext'], weight: '400', variable: '--font-letters', display: 'swap' })
const reading = Figtree({ subsets: ['latin', 'latin-ext'], weight: 'variable', variable: '--font-reading', display: 'swap' })

export const fonts = `${letters.variable} ${reading.variable}`
