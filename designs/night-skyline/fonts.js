import { Josefin_Sans, Mulish, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'

const sky = Josefin_Sans({ subsets: ['latin', 'latin-ext'], variable: '--ns-sky' })
const text = Mulish({ subsets: ['latin', 'latin-ext', 'cyrillic'], variable: '--ns-text' })
// fetched only when the page has letters that need them
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], weight: 'variable', variable: '--ns-arabic', preload: false, adjustFontFallback: false })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], weight: 'variable', variable: '--ns-hebrew', preload: false, adjustFontFallback: false })

export const fonts = [sky, text, arabic, hebrew].map((f) => f.variable).join(' ')
