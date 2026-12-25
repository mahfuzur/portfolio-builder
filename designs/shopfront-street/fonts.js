// Bungee and its shade layer for the boards, Yellowtail for glass and hanging signs, Asap for tickets and cards.
// Noto Sans writes the scripts those lack; its files are fetched only when their letters are on the page.
import { Asap, Bungee, Bungee_Shade, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew, Yellowtail } from 'next/font/google'

const board = Bungee({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--sf-board' })
const shade = Bungee_Shade({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--sf-shade' })
const script = Yellowtail({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--sf-script' })
const text = Asap({ subsets: ['latin'], variable: '--sf-text' })
const noto = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--sf-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--sf-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--sf-hebrew' })

export const fonts = [board, shade, script, text, noto, arabic, hebrew].map((f) => f.variable).join(' ')
