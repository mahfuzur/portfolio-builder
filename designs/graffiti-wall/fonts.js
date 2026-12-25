// Bungee Shade and Bungee paint the pieces, Stardos Stencil is cut into the cards, Permanent Marker writes the tags and notes.
// The Noto faces take over for scripts those three have no letters for. A browser fetches them only when it meets such letters.
import { Bungee, Bungee_Shade, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew, Permanent_Marker, Stardos_Stencil } from 'next/font/google'

const solid = Bungee({ subsets: ['latin', 'latin-ext'], weight: '400', adjustFontFallback: false, variable: '--gw-solid' })
const shade = Bungee_Shade({ subsets: ['latin', 'latin-ext'], weight: '400', adjustFontFallback: false, variable: '--gw-shade' })
const stencil = Stardos_Stencil({ subsets: ['latin'], weight: ['400', '700'], adjustFontFallback: false, variable: '--gw-stencil' })
const marker = Permanent_Marker({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--gw-marker' })
const noto = Noto_Sans({ subsets: ['cyrillic', 'greek', 'devanagari'], preload: false, adjustFontFallback: false, variable: '--gw-noto' })
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], preload: false, adjustFontFallback: false, variable: '--gw-arabic' })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], preload: false, adjustFontFallback: false, variable: '--gw-hebrew' })

export const fonts = [solid, shade, stencil, marker, noto, arabic, hebrew].map((f) => f.variable).join(' ')
