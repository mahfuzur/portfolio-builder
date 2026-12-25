// Crimson Pro writes the tag and the cards, Jost the labels along the measured radius. No metric-matched
// fallbacks: those are built on Times and Arial, which would take other scripts before the visitor's own faces could.
import { Crimson_Pro, Jost } from 'next/font/google'

const serif = Crimson_Pro({ subsets: ['latin'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--tr-crimson' })
const sans = Jost({ subsets: ['latin'], adjustFontFallback: false, variable: '--tr-jost' })

export const fontVars = `${serif.variable} ${sans.variable}`
