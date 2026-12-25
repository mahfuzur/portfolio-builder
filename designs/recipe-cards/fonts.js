// Indie Flower is the handwriting, Josefin Slab the printed words.
// Noto Sans writes the scripts those two lack; its files are fetched only when their letters are on the page.
import { Indie_Flower, Josefin_Slab, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'

const hand = Indie_Flower({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--rc-hand' })
const printed = Josefin_Slab({ subsets: ['latin'], weight: ['600', '700'], adjustFontFallback: false, variable: '--rc-printed' })
const noto = Noto_Sans({ weight: '400', style: ['normal', 'italic'], preload: false, adjustFontFallback: false, variable: '--rc-noto' })
const arabic = Noto_Sans_Arabic({ weight: '400', preload: false, adjustFontFallback: false, variable: '--rc-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: '400', preload: false, adjustFontFallback: false, variable: '--rc-hebrew' })

export const fonts = [hand, printed, noto, arabic, hebrew].map((f) => f.variable).join(' ')
