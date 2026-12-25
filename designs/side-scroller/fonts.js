// Baloo 2 is for titles and signposts, Nunito Sans for captions.
// Noto Sans writes the scripts those two lack; its files are fetched only when their letters are on the page.
import { Baloo_2, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew, Nunito_Sans } from 'next/font/google'

const sign = Baloo_2({ subsets: ['latin'], variable: '--ss-sign' })
const text = Nunito_Sans({ subsets: ['latin'], variable: '--ss-text' })
const noto = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--ss-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--ss-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--ss-hebrew' })

export const fonts = [sign, text, noto, arabic, hebrew].map((f) => f.variable).join(' ')
