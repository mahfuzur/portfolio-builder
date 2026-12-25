// Doto lights the dots, Big Shoulders is painted on the steel and the tin plates, Archivo sets the reports.
// The Noto faces carry the scripts those three lack. They are not preloaded, so a browser fetches one
// only when its letters are on the page. No stand-in faces: they would catch those letters first.
import { Archivo, Big_Shoulders, Doto, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'

const dots = Doto({ subsets: ['latin', 'latin-ext'], axes: ['ROND'], adjustFontFallback: false, variable: '--sb-dots' })
const paint = Big_Shoulders({ subsets: ['latin', 'latin-ext'], axes: ['opsz'], adjustFontFallback: false, variable: '--sb-paint' })
const text = Archivo({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--sb-text' })
const noto = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--sb-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--sb-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--sb-hebrew' })

export const fonts = [dots, paint, text, noto, arabic, hebrew].map((f) => f.variable).join(' ')
