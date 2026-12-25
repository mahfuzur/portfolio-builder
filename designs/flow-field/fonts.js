// Both faces are under the SIL Open Font License. Scripts they do not cover fall through to the visitor's own
// faces: next/font's metric fallbacks are off, because they would stand in front of those.
import { Instrument_Sans, Instrument_Serif } from 'next/font/google'

const serif = Instrument_Serif({ subsets: ['latin', 'latin-ext'], weight: '400', adjustFontFallback: false, variable: '--ff-serif' })
const sans = Instrument_Sans({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--ff-sans' })

export const fonts = `${serif.variable} ${sans.variable}`
