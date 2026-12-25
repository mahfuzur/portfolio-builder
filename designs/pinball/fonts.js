// Bungee is cut on the playfield, Doto runs on the display, Work Sans sets the story cards.
// The Noto faces carry the scripts those three lack. They are not preloaded, so a browser
// fetches one only when its letters are on the page.
import { Bungee, Doto, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew, Work_Sans } from 'next/font/google'

const sign = Bungee({ subsets: ['latin'], weight: '400', variable: '--pb-sign' })
const dots = Doto({ subsets: ['latin', 'latin-ext'], axes: ['ROND'], variable: '--pb-dots' })
const text = Work_Sans({ subsets: ['latin'], variable: '--pb-text' })
const noto = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--pb-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--pb-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--pb-hebrew' })

export const fonts = [sign, dots, text, noto, arabic, hebrew].map((f) => f.variable).join(' ')
