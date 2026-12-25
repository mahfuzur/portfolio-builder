// Audiowide is the chrome, Yellowtail the script, Exo 2 everything read on a board.
// The Noto faces write the scripts those three lack; their files are fetched only when their letters are on the page.
import { Audiowide, Exo_2, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Hebrew, Yellowtail } from 'next/font/google'

const chrome = Audiowide({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--sh-chrome' })
const script = Yellowtail({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--sh-script' })
const text = Exo_2({ subsets: ['latin'], adjustFontFallback: false, variable: '--sh-text' })
const noto = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--sh-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--sh-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--sh-hebrew' })
const devanagari = Noto_Sans_Devanagari({ preload: false, adjustFontFallback: false, variable: '--sh-devanagari' })
const bengali = Noto_Sans_Bengali({ preload: false, adjustFontFallback: false, variable: '--sh-bengali' })

export const FONTS = [chrome, script, text, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
