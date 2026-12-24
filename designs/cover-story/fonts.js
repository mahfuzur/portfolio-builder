// The two faces of the magazine, and the Noto faces that carry the scripts they lack.
// The Noto faces are not preloaded, so a browser fetches one only when its letters are on the page.
import { DM_Serif_Display, Noto_Naskh_Arabic, Noto_Serif_Display, Noto_Serif_Hebrew, Work_Sans } from 'next/font/google'

const display = DM_Serif_Display({ subsets: ['latin'], weight: '400', variable: '--cs-display' })
const text = Work_Sans({ subsets: ['latin'], variable: '--cs-text' })
const noto = Noto_Serif_Display({ weight: '800', preload: false, variable: '--cs-noto' })
const arabic = Noto_Naskh_Arabic({ weight: '700', preload: false, variable: '--cs-arabic' })
const hebrew = Noto_Serif_Hebrew({ weight: '800', preload: false, variable: '--cs-hebrew' })

export const fontVars = [display, text, noto, arabic, hebrew].map((f) => f.variable).join(' ')
