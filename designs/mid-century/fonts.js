// Outfit for everything, Yellowtail for the one script word of each section. Noto Sans writes the scripts the two
// lack; its files are fetched only when their letters are on the page.
import { Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Hebrew, Outfit, Yellowtail } from 'next/font/google'

// no stand-in font after Outfit: it would have Arabic and Hebrew letters of its own and keep Noto Sans from its turn
const text = Outfit({ subsets: ['latin'], adjustFontFallback: false, variable: '--mc-text' })
const script = Yellowtail({ subsets: ['latin'], weight: '400', variable: '--mc-script' })
const noto = Noto_Sans({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--mc-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--mc-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--mc-hebrew' })
const bengali = Noto_Sans_Bengali({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--mc-bengali' })
const devanagari = Noto_Sans_Devanagari({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--mc-devanagari' })

export const fonts = [text, script, noto, arabic, hebrew, bengali, devanagari].map((x) => x.variable).join(' ')
