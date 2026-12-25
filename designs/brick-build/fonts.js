import { Atkinson_Hyperlegible, Fredoka, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'

const round = Fredoka({ subsets: ['latin'], weight: ['500', '600'], variable: '--bk-round' })
const text = Atkinson_Hyperlegible({ subsets: ['latin'], weight: ['400', '700'], variable: '--bk-text' })
// only fetched by a visitor whose page has these scripts in it
const noto = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--bk-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--bk-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--bk-hebrew' })

export const fontClass = [round, text, noto, arabic, hebrew].map((f) => f.variable).join(' ')

const others = [noto, arabic, hebrew].map((f) => f.style.fontFamily).join(', ')
// for text painted on the bricks
export const PRINT = `${round.style.fontFamily}, ${others}, sans-serif`
