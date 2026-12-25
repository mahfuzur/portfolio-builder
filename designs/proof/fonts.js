// Old Standard TT stands in for Latin Modern Roman, which Google Fonts does not offer: both
// descend from the modern-style romans that mathematics was set in. STIX Two Text and the
// Noto faces take over for letters it lacks. Those are not preloaded, so a browser fetches
// one only when its letters are on the page.
import {
  Noto_Naskh_Arabic,
  Noto_Serif_Armenian,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Georgian,
  Noto_Serif_Hebrew,
  Noto_Serif_Tamil,
  Noto_Serif_Thai,
  Old_Standard_TT,
  STIX_Two_Text,
} from 'next/font/google'

const old = Old_Standard_TT({ subsets: ['latin'], weight: ['400', '700'], style: ['normal', 'italic'], variable: '--pf-old' })
const stix = STIX_Two_Text({ subsets: ['latin'], style: ['normal', 'italic'], preload: false, variable: '--pf-stix' })
const arabic = Noto_Naskh_Arabic({ preload: false, variable: '--pf-arabic' })
const armenian = Noto_Serif_Armenian({ preload: false, variable: '--pf-armenian' })
const bengali = Noto_Serif_Bengali({ preload: false, variable: '--pf-bengali' })
const devanagari = Noto_Serif_Devanagari({ preload: false, variable: '--pf-devanagari' })
const georgian = Noto_Serif_Georgian({ preload: false, variable: '--pf-georgian' })
const hebrew = Noto_Serif_Hebrew({ preload: false, variable: '--pf-hebrew' })
const tamil = Noto_Serif_Tamil({ preload: false, variable: '--pf-tamil' })
const thai = Noto_Serif_Thai({ preload: false, variable: '--pf-thai' })

export const fontVars = [old, stix, arabic, armenian, bengali, devanagari, georgian, hebrew, tamil, thai].map((f) => f.variable).join(' ')
