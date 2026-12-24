// The faces on the desk. The Noto faces carry the scripts the first three lack; they are not
// preloaded, so a browser fetches one only when its letters are on the page. No metric-matched
// fallbacks: those are built on Arial, which would take the other scripts before Noto could.
import {
  Cabin,
  Covered_By_Your_Grace,
  Noto_Sans_Arabic,
  Noto_Sans_Hebrew,
  Noto_Sans_Mono,
  Special_Elite,
} from 'next/font/google'

const typed = Special_Elite({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--lo-typed' })
const printed = Cabin({ subsets: ['latin'], weight: ['500', '700'], adjustFontFallback: false, variable: '--lo-printed' })
const pencil = Covered_By_Your_Grace({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--lo-pencil' })
const mono = Noto_Sans_Mono({ weight: '400', preload: false, adjustFontFallback: false, variable: '--lo-mono' })
const arabic = Noto_Sans_Arabic({ weight: '400', preload: false, adjustFontFallback: false, variable: '--lo-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: '400', preload: false, adjustFontFallback: false, variable: '--lo-hebrew' })

export const fontVars = [typed, printed, pencil, mono, arabic, hebrew].map((f) => f.variable).join(' ')
