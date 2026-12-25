// Chango letters the fronts and the sign, Caveat writes the messages, Josefin Sans prints the small lines.
// Noto Sans italic writes messages in scripts Caveat is not meant for; its files are fetched only when their letters appear.
import { Caveat, Chango, Josefin_Sans, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'

const chango = Chango({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--pr-chango' })
const caveat = Caveat({ subsets: ['latin'], weight: ['500', '700'], adjustFontFallback: false, variable: '--pr-caveat' })
const josefin = Josefin_Sans({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--pr-josefin' })
const noto = Noto_Sans({ weight: ['500'], style: 'italic', preload: false, adjustFontFallback: false, variable: '--pr-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['500'], preload: false, adjustFontFallback: false, variable: '--pr-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['500'], preload: false, adjustFontFallback: false, variable: '--pr-hebrew' })

export const fontVars = [chango, caveat, josefin, noto, arabic, hebrew].map((f) => f.variable).join(' ')
