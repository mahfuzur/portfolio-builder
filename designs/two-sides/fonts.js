// Archivo speaks for work, Fraunces for the rest and for the name.
// The Noto faces carry the scripts those two lack; a browser fetches one only when its letters are on the page.
import { Archivo, Fraunces, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'

const work = Archivo({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--ts-work' })
const life = Fraunces({ subsets: ['latin'], axes: ['SOFT', 'WONK', 'opsz'], adjustFontFallback: false, variable: '--ts-life' })
const noto = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--ts-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--ts-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--ts-hebrew' })

export const fonts = [work, life, noto, arabic, hebrew].map((f) => f.variable).join(' ')
