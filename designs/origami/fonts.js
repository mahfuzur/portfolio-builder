// Shippori Mincho for titles, Klee One for what is printed on the paper. Noto Sans writes the scripts the two
// lack; its files are fetched only when their letters are on the page.
import { Klee_One, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Bengali, Noto_Sans_Hebrew, Shippori_Mincho } from 'next/font/google'

const title = Shippori_Mincho({ subsets: ['latin'], weight: ['500', '700'], variable: '--og-title' })
const body = Klee_One({ subsets: ['latin'], weight: ['400', '600'], variable: '--og-body' })
const noto = Noto_Sans({ weight: ['400', '600'], preload: false, adjustFontFallback: false, variable: '--og-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '600'], preload: false, adjustFontFallback: false, variable: '--og-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '600'], preload: false, adjustFontFallback: false, variable: '--og-hebrew' })
const bengali = Noto_Sans_Bengali({ weight: ['400', '600'], preload: false, adjustFontFallback: false, variable: '--og-bengali' })

export const fonts = [title, body, noto, arabic, hebrew, bengali].map((f) => f.variable).join(' ')
