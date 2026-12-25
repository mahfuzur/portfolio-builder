// Rock Salt is the chalk and the find tags, Work Sans the register and everything that is read at length.
// Caveat writes the names Rock Salt has no letters for, and the Noto faces carry the scripts neither has.
// They are not preloaded, so a browser fetches one only when its letters are on the page.
import { Caveat, Noto_Naskh_Arabic, Noto_Sans_Hebrew, Rock_Salt, Work_Sans } from 'next/font/google'

const chalk = Rock_Salt({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--fd-chalk' })
const text = Work_Sans({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--fd-text' })
const hand = Caveat({ preload: false, adjustFontFallback: false, variable: '--fd-hand' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--fd-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--fd-hebrew' })

export const fonts = [chalk, text, hand, arabic, hebrew].map((f) => f.variable).join(' ')
