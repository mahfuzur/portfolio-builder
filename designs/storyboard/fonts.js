// Cabin Sketch for the lettered name, Schoolbell for the notes, Libre Franklin for what is printed on the sheets.
// Schoolbell and Cabin Sketch have Latin letters only; every other script falls through to the reader's own system face.
import { Cabin_Sketch, Libre_Franklin, Schoolbell } from 'next/font/google'

const letters = Cabin_Sketch({ subsets: ['latin'], weight: ['400', '700'], adjustFontFallback: false, variable: '--sb-letters' })
const hand = Schoolbell({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--sb-hand' })
const print = Libre_Franklin({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--sb-print' })

export const fontVars = [letters, hand, print].map((f) => f.variable).join(' ')
