// Barlow writes the names, the title block and the cards; Barlow Condensed the key and crowded names.
// Scripts these two lack are left to the visitor's own system face, as the brief asks. No metric-matched
// fallbacks: those are built on Arial, which would step in before the system face could.
import { Barlow, Barlow_Condensed } from 'next/font/google'

const text = Barlow({ subsets: ['latin', 'latin-ext', 'vietnamese'], weight: ['400', '500', '600'], adjustFontFallback: false, variable: '--tm-text' })
const tight = Barlow_Condensed({ subsets: ['latin', 'latin-ext', 'vietnamese'], weight: ['500', '600'], adjustFontFallback: false, variable: '--tm-tight' })

export const fonts = `${text.variable} ${tight.variable}`
