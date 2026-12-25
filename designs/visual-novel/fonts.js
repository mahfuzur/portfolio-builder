// Alegreya speaks, Alegreya Sans SC prints the name tag, Sometype Mono labels the place. The Noto faces carry
// Arabic and Hebrew, which those do not have; a browser fetches one only when its letters are on the page.
import { Alegreya, Alegreya_Sans_SC, Noto_Naskh_Arabic, Noto_Serif_Hebrew, Sometype_Mono } from 'next/font/google'

const voice = Alegreya({ subsets: ['latin'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--vn-voice' })
const tag = Alegreya_Sans_SC({ subsets: ['latin'], weight: ['500', '700', '800'], adjustFontFallback: false, variable: '--vn-tag' })
const mono = Sometype_Mono({ subsets: ['latin'], variable: '--vn-mono' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--vn-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--vn-hebrew' })

export const fonts = [voice, tag, mono, arabic, hebrew].map((f) => f.variable).join(' ')
