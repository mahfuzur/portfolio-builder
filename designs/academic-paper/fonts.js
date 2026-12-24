// STIX Two Text sets the article, Source Sans 3 the rail, figure labels and captions.
// The Noto faces take over for scripts STIX lacks. They are not preloaded, so a
// browser fetches one only when its letters are on the page.
import {
  Noto_Naskh_Arabic,
  Noto_Serif,
  Noto_Serif_Armenian,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Georgian,
  Noto_Serif_Hebrew,
  Noto_Serif_Tamil,
  Noto_Serif_Thai,
  Source_Sans_3,
  STIX_Two_Text,
} from 'next/font/google'

const serif = STIX_Two_Text({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--ap-stix' })
const sans = Source_Sans_3({ subsets: ['latin'], variable: '--ap-source' })
const noto = Noto_Serif({ style: ['normal', 'italic'], preload: false, variable: '--ap-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, variable: '--ap-arabic' })
const armenian = Noto_Serif_Armenian({ preload: false, variable: '--ap-armenian' })
const bengali = Noto_Serif_Bengali({ preload: false, variable: '--ap-bengali' })
const devanagari = Noto_Serif_Devanagari({ preload: false, variable: '--ap-devanagari' })
const georgian = Noto_Serif_Georgian({ preload: false, variable: '--ap-georgian' })
const hebrew = Noto_Serif_Hebrew({ preload: false, variable: '--ap-hebrew' })
const tamil = Noto_Serif_Tamil({ preload: false, variable: '--ap-tamil' })
const thai = Noto_Serif_Thai({ preload: false, variable: '--ap-thai' })

export const fontVars = [serif, sans, noto, arabic, armenian, bengali, devanagari, georgian, hebrew, tamil, thai].map((f) => f.variable).join(' ')
