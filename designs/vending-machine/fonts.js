// Anton is the lit header, VT323 the display and the slot codes, Lexend the packs and the labels.
// Gochi Hand writes the sticker on the glass. The Noto faces are fetched only when their letters are on the page.
import { Anton, Gochi_Hand, Lexend, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew, VT323 } from 'next/font/google'

const anton = Anton({ subsets: ['latin', 'latin-ext'], weight: '400', adjustFontFallback: false, variable: '--vm-anton' })
const segment = VT323({ subsets: ['latin'], weight: '400', variable: '--vm-vt' })
const lexend = Lexend({ subsets: ['latin'], adjustFontFallback: false, variable: '--vm-lexend' })
const hand = Gochi_Hand({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--vm-hand' })
const noto = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--vm-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--vm-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--vm-hebrew' })

export const fonts = [anton, segment, lexend, hand, noto, arabic, hebrew].map((f) => f.variable).join(' ')
