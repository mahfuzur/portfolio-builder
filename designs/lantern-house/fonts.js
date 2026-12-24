import {
  Alegreya_Sans,
  IM_Fell_Double_Pica,
  Noto_Naskh_Arabic,
  Noto_Serif,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
} from 'next/font/google'

const fell = IM_Fell_Double_Pica({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--lh-fell' })
const sans = Alegreya_Sans({ subsets: ['latin'], weight: ['400', '500'], variable: '--lh-sans' })
// The old book face only has western letters. These stand in for the rest, and
// the browser fetches one only when the page has a letter that needs it.
const noto = Noto_Serif({ weight: '400', preload: false, variable: '--lh-noto' })
const arabic = Noto_Naskh_Arabic({ weight: '400', preload: false, variable: '--lh-arabic' })
const hebrew = Noto_Serif_Hebrew({ weight: '400', preload: false, variable: '--lh-hebrew' })
const devanagari = Noto_Serif_Devanagari({ weight: '400', preload: false, variable: '--lh-devanagari' })
const bengali = Noto_Serif_Bengali({ weight: '400', preload: false, variable: '--lh-bengali' })

export const fonts = [fell, sans, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
