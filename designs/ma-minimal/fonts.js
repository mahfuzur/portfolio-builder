// One weight of each face. Both are Japanese fonts, so each arrives as about 120 small files;
// a browser fetches only the ones whose letters are on the page.
import { Murecho, Shippori_Mincho } from 'next/font/google'

const mincho = Shippori_Mincho({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--ma-mincho' })
const murecho = Murecho({ subsets: ['latin'], weight: '300', adjustFontFallback: false, variable: '--ma-murecho' })

export const fontVars = `${mincho.variable} ${murecho.variable}`
