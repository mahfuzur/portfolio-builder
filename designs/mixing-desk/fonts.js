// Rajdhani is engraved in the panel, Caveat is the felt pen on the tape, Archivo is printed on the track sheet.
// The Noto faces are fetched only when the page has letters the first three lack.
import { Archivo, Caveat, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew, Rajdhani } from 'next/font/google'

const panel = Rajdhani({ subsets: ['latin'], weight: ['500', '600', '700'], adjustFontFallback: false, variable: '--md-panel' })
const pen = Caveat({ subsets: ['latin'], weight: ['500', '700'], adjustFontFallback: false, variable: '--md-pen' })
const sheet = Archivo({ subsets: ['latin'], weight: ['500', '700'], adjustFontFallback: false, variable: '--md-sheet' })
const noto = Noto_Sans({ weight: ['500', '700'], preload: false, adjustFontFallback: false, variable: '--md-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['500', '700'], preload: false, adjustFontFallback: false, variable: '--md-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--md-hebrew' })

export const fonts = [panel, pen, sheet, noto, arabic, hebrew].map((f) => f.variable).join(' ')
