import { Cinzel, Cormorant_Garamond } from 'next/font/google'

// Numerals and titles in Cinzel, everything that is read in Cormorant Garamond.
// Scripts these two lack fall to the reader's own serif, which card-spread.module.css names.
const title = Cinzel({ subsets: ['latin'], adjustFontFallback: false, variable: '--cs-cinzel' })
const text = Cormorant_Garamond({ subsets: ['latin'], adjustFontFallback: false, style: ['normal', 'italic'], variable: '--cs-cormorant' })

export const fonts = `${title.variable} ${text.variable}`
