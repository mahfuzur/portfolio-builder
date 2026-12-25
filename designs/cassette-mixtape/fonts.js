// Reenie Beanie writes the titles, Gochi Hand the track lines, Atkinson Hyperlegible is the print.
// All three cover Latin only: words in other scripts are set in the visitor's own system face (see Hand.jsx).
import { Atkinson_Hyperlegible, Gochi_Hand, Reenie_Beanie } from 'next/font/google'

const title = Reenie_Beanie({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--cm-title' })
const hand = Gochi_Hand({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--cm-hand' })
const print = Atkinson_Hyperlegible({ subsets: ['latin'], weight: ['400', '700'], adjustFontFallback: false, variable: '--cm-print' })

export const fontVars = [title, hand, print].map((f) => f.variable).join(' ')
