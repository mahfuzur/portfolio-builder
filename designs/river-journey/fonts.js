// Alegreya for the name and the reading, Alegreya Sans SC for the labels on the map. Letters these lack come from
// the visitor's own fonts. No metric-matched fallbacks: those would take the other scripts first.
import { Alegreya, Alegreya_Sans_SC } from 'next/font/google'

const text = Alegreya({ subsets: ['latin', 'latin-ext'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--rj-text' })
const label = Alegreya_Sans_SC({ subsets: ['latin', 'latin-ext'], weight: ['500', '700'], adjustFontFallback: false, variable: '--rj-label' })

export const fonts = `${text.variable} ${label.variable}`
