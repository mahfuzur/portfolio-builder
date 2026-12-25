// Marcellus for number plates, fobs and door signs, Sacramento for the signature, Lato inside the rooms.
// Letters none of them have come from the visitor's own fonts.
import { Lato, Marcellus, Sacramento } from 'next/font/google'

const sign = Marcellus({ subsets: ['latin', 'latin-ext'], weight: '400', variable: '--hk-sign' })
const hand = Sacramento({ subsets: ['latin', 'latin-ext'], weight: '400', variable: '--hk-hand', adjustFontFallback: false })
const text = Lato({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], variable: '--hk-text' })

export const fonts = [sign, hand, text].map((f) => f.variable).join(' ')
