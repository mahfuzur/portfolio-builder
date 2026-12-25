// Both faces are Japanese fonts, so each arrives as about 120 small files in the build;
// a browser fetches only the ones whose letters are on the page.
import { M_PLUS_1p, Shippori_Mincho } from 'next/font/google'

const title = Shippori_Mincho({ subsets: ['latin'], weight: ['500', '700'], variable: '--bg-title' })
const text = M_PLUS_1p({ subsets: ['latin'], weight: ['400', '700'], variable: '--bg-text' })

export const fonts = `${title.variable} ${text.variable}`
