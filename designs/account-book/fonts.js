// Alegreya writes the entries and the figures, Alegreya SC prints the headings, Pinyon Script is the
// clerk's round hand on the label. The Noto faces carry Arabic and Hebrew, which those three lack; they
// are not preloaded, so a browser fetches one only when its letters are on the page. No metric-matched
// fallbacks: those are built on Times or Arial, which would take the other scripts before Noto could.
import { Alegreya, Alegreya_SC, Noto_Naskh_Arabic, Noto_Serif_Hebrew, Pinyon_Script } from 'next/font/google'

const text = Alegreya({ subsets: ['latin'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--ab-text' })
const caps = Alegreya_SC({ subsets: ['latin'], weight: ['500', '700'], adjustFontFallback: false, variable: '--ab-caps' })
const script = Pinyon_Script({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--ab-script' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--ab-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--ab-hebrew' })

export const fontVars = [text, caps, script, arabic, hebrew].map((f) => f.variable).join(' ')
