// Share Tech Mono prints every line, Libre Barcode 128 the code at the foot. Share Tech Mono is Latin
// only: other scripts fall to Noto Sans Mono, then to the reader's own monospace face.
// No metric-matched fallbacks: they are built on Arial, which would answer before Noto could.
import { Libre_Barcode_128, Noto_Sans_Mono, Share_Tech_Mono } from 'next/font/google'

const print = Share_Tech_Mono({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--tr-print' })
const wide = Noto_Sans_Mono({ weight: '400', preload: false, adjustFontFallback: false, variable: '--tr-wide' })
const bars = Libre_Barcode_128({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--tr-bars' })

export const fontVars = [print, wide, bars].map((f) => f.variable).join(' ')
