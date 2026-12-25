// Lexend for everything on screen, Sometype Mono for the hint line, Noto Sans for the scripts Lexend does not have.
import { Lexend, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew, Sometype_Mono } from 'next/font/google'

const lexend = Lexend({ subsets: ['latin'], variable: '--lr-lexend' })
const mono = Sometype_Mono({ subsets: ['latin'], variable: '--lr-mono' })
const noto = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--lr-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--lr-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--lr-hebrew' })

export const fonts = [lexend, mono, noto, arabic, hebrew].map((f) => f.variable).join(' ')
