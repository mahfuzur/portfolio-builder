// Fraunces is the family on show and Commissioner sets the labels and notes.
// The Noto faces take over for scripts Fraunces lacks. They are not preloaded,
// so a browser fetches one only when its letters are on the sheet.
import {
  Commissioner,
  Fraunces,
  Noto_Naskh_Arabic,
  Noto_Serif,
  Noto_Serif_Armenian,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Ethiopic,
  Noto_Serif_Georgian,
  Noto_Serif_Gujarati,
  Noto_Serif_Gurmukhi,
  Noto_Serif_Hebrew,
  Noto_Serif_Kannada,
  Noto_Serif_Malayalam,
  Noto_Serif_Tamil,
  Noto_Serif_Telugu,
  Noto_Serif_Thai,
} from 'next/font/google'

const show = Fraunces({ subsets: ['latin'], style: ['normal', 'italic'], axes: ['opsz'], variable: '--ts-show' })
const label = Commissioner({ subsets: ['latin'], variable: '--ts-label' })
const noto = Noto_Serif({ style: ['normal', 'italic'], preload: false, variable: '--ts-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, variable: '--ts-arabic' })
const armenian = Noto_Serif_Armenian({ preload: false, variable: '--ts-armenian' })
const bengali = Noto_Serif_Bengali({ preload: false, variable: '--ts-bengali' })
const devanagari = Noto_Serif_Devanagari({ preload: false, variable: '--ts-devanagari' })
const ethiopic = Noto_Serif_Ethiopic({ preload: false, variable: '--ts-ethiopic' })
const georgian = Noto_Serif_Georgian({ preload: false, variable: '--ts-georgian' })
const gujarati = Noto_Serif_Gujarati({ preload: false, variable: '--ts-gujarati' })
const gurmukhi = Noto_Serif_Gurmukhi({ preload: false, variable: '--ts-gurmukhi' })
const hebrew = Noto_Serif_Hebrew({ preload: false, variable: '--ts-hebrew' })
const kannada = Noto_Serif_Kannada({ preload: false, variable: '--ts-kannada' })
const malayalam = Noto_Serif_Malayalam({ preload: false, variable: '--ts-malayalam' })
const tamil = Noto_Serif_Tamil({ preload: false, variable: '--ts-tamil' })
const telugu = Noto_Serif_Telugu({ preload: false, variable: '--ts-telugu' })
const thai = Noto_Serif_Thai({ preload: false, variable: '--ts-thai' })

export const fontVars = [show, label, noto, arabic, armenian, bengali, devanagari, ethiopic, georgian, gujarati, gurmukhi, hebrew, kannada, malayalam, tamil, telugu, thai]
  .map((f) => f.variable)
  .join(' ')
