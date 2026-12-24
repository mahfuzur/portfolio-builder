// Every face the paper is set in. The Noto faces carry the scripts the others lack;
// they are not preloaded, so a browser fetches one only when its letters are on the page.
import {
  Noto_Naskh_Arabic,
  Noto_Serif,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
  Old_Standard_TT,
  Playfair_Display,
  Sofia_Sans_Extra_Condensed,
  UnifrakturCook,
} from 'next/font/google'

const blackletter = UnifrakturCook({ subsets: ['latin'], weight: '700', variable: '--mb-blackletter' })
const headline = Playfair_Display({ subsets: ['latin'], weight: '900', variable: '--mb-headline' })
const text = Old_Standard_TT({ subsets: ['latin'], weight: ['400', '700'], style: ['normal', 'italic'], variable: '--mb-text' })
const condensed = Sofia_Sans_Extra_Condensed({ subsets: ['latin'], weight: ['600', '800'], variable: '--mb-condensed' })
const noto = Noto_Serif({ weight: ['400', '900'], preload: false, variable: '--mb-noto' })
const arabic = Noto_Naskh_Arabic({ weight: ['400', '700'], preload: false, variable: '--mb-arabic' })
const hebrew = Noto_Serif_Hebrew({ weight: ['400', '900'], preload: false, variable: '--mb-hebrew' })
const devanagari = Noto_Serif_Devanagari({ weight: ['400', '900'], preload: false, variable: '--mb-devanagari' })
const bengali = Noto_Serif_Bengali({ weight: ['400', '900'], preload: false, variable: '--mb-bengali' })

export const fontVars = [blackletter, headline, text, condensed, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
