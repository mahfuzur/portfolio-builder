// Archivo Black shouts, Archivo labels, Merriweather tells the story.
// The Noto faces carry the scripts those lack. They are not preloaded, so a browser
// fetches one only when its letters are on the page. The size-matched Arial that Next
// would put behind the first three is left out: it would catch those letters first.
import { Archivo, Archivo_Black, Merriweather, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'

const black = Archivo_Black({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--bd-black' })
const label = Archivo({ subsets: ['latin'], weight: ['500', '700'], adjustFontFallback: false, variable: '--bd-label' })
const story = Merriweather({ subsets: ['latin'], weight: ['400', '700'], adjustFontFallback: false, variable: '--bd-story' })
const noto = Noto_Sans({ weight: ['400', '700', '900'], preload: false, adjustFontFallback: false, variable: '--bd-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '700', '900'], preload: false, adjustFontFallback: false, variable: '--bd-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '700', '900'], preload: false, adjustFontFallback: false, variable: '--bd-hebrew' })

export const fonts = [black, label, story, noto, arabic, hebrew].map((f) => f.variable).join(' ')
