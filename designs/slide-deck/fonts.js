// Archivo, in its wider widths, sets the slides. Source Serif 4 sets the speaker notes.
// Noto Sans writes the scripts Archivo lacks; its files are fetched only when their letters are on the page.
import { Archivo, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew, Source_Serif_4 } from 'next/font/google'

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], adjustFontFallback: false, variable: '--sd-archivo' })
const serif = Source_Serif_4({ subsets: ['latin'], adjustFontFallback: false, variable: '--sd-serif' })
const noto = Noto_Sans({ weight: ['500', '700'], preload: false, adjustFontFallback: false, variable: '--sd-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['500', '700'], preload: false, adjustFontFallback: false, variable: '--sd-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['500', '700'], preload: false, adjustFontFallback: false, variable: '--sd-hebrew' })

export const fonts = [archivo, serif, noto, arabic, hebrew].map((f) => f.variable).join(' ')
