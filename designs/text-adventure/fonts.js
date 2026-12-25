// Azeret Mono is the voice of the story. It has Latin letters only, so Noto Sans Mono writes Cyrillic,
// Greek and Vietnamese, and Noto Sans writes Arabic and Hebrew, which have no monospaced Noto face here.
// Those three are not preloaded: a browser fetches one only when its letters are on the page.
import { Azeret_Mono, Noto_Sans_Arabic, Noto_Sans_Hebrew, Noto_Sans_Mono } from 'next/font/google'

const azeret = Azeret_Mono({ subsets: ['latin', 'latin-ext'], weight: ['400', '600'], adjustFontFallback: false, variable: '--ta-mono' })
const noto = Noto_Sans_Mono({ weight: ['400', '600'], preload: false, adjustFontFallback: false, variable: '--ta-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '600'], preload: false, adjustFontFallback: false, variable: '--ta-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '600'], preload: false, adjustFontFallback: false, variable: '--ta-hebrew' })

export const fonts = [azeret, noto, arabic, hebrew].map((f) => f.variable).join(' ')
