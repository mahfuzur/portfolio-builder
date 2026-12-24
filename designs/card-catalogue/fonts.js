import { Cutive_Mono, Libre_Caslon_Display, Noto_Sans_Mono } from 'next/font/google'

const typed = Cutive_Mono({ subsets: ['latin', 'latin-ext'], weight: '400', variable: '--font-typed', adjustFontFallback: false })
const plate = Libre_Caslon_Display({ subsets: ['latin'], weight: '400', variable: '--font-plate', adjustFontFallback: false })
// For scripts the typewriter has no keys for. Fetched only when a page needs one of its letters.
const noto = Noto_Sans_Mono({ subsets: ['cyrillic', 'greek'], weight: '400', variable: '--font-noto', adjustFontFallback: false, preload: false })

export const fonts = `${typed.variable} ${plate.variable} ${noto.variable}`
