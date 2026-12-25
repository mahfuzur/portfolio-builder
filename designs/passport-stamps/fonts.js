// Fira Mono prints the data, Barlow Condensed letters the stamps, Spectral sets the headings and
// Nanum Pen Script is the pen. The Noto faces carry the scripts those four lack; they are not
// preloaded, so a browser fetches one only when its letters are on the page. No metric-matched
// fallbacks: those are built on Arial, which would take the other scripts before Noto could.
import {
  Barlow_Condensed,
  Fira_Mono,
  Nanum_Pen_Script,
  Noto_Sans_Arabic,
  Noto_Sans_Hebrew,
  Noto_Sans_Mono,
  Spectral,
} from 'next/font/google'

const data = Fira_Mono({ subsets: ['latin'], weight: ['400', '500'], adjustFontFallback: false, variable: '--ps-data' })
const caps = Barlow_Condensed({ subsets: ['latin'], weight: ['600', '700'], adjustFontFallback: false, variable: '--ps-caps' })
const head = Spectral({ subsets: ['latin'], weight: ['400', '500'], adjustFontFallback: false, variable: '--ps-head' })
const pen = Nanum_Pen_Script({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--ps-pen' })
const mono = Noto_Sans_Mono({ weight: '400', preload: false, adjustFontFallback: false, variable: '--ps-mono' })
const arabic = Noto_Sans_Arabic({ weight: '400', preload: false, adjustFontFallback: false, variable: '--ps-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: '400', preload: false, adjustFontFallback: false, variable: '--ps-hebrew' })

export const fontVars = [data, caps, head, pen, mono, arabic, hebrew].map((f) => f.variable).join(' ')
