// VT323 for everything on the tube. The Noto faces only load when a résumé uses their script.
import { Noto_Sans_Arabic, Noto_Sans_Hebrew, Noto_Sans_Mono, VT323 } from 'next/font/google'

const tube = VT323({ subsets: ['latin'], weight: '400', variable: '--bs-tube' })
const noto = Noto_Sans_Mono({ preload: false, adjustFontFallback: false, variable: '--bs-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--bs-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--bs-hebrew' })

export const fonts = [tube, noto, arabic, hebrew].map((f) => f.variable).join(' ')
