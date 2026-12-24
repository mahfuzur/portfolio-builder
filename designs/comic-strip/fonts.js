// Bangers for lettering and sounds, Comic Neue for speech, Noto Sans for every script those two lack.
// No measured stand-ins: they are Arial, and would answer for letters that Noto should set.
// The Noto files are not preloaded: a browser fetches one only when its letters are on the page.
import { Bangers, Comic_Neue, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Bengali, Noto_Sans_Hebrew } from 'next/font/google'

const title = Bangers({ subsets: ['latin', 'latin-ext'], weight: '400', adjustFontFallback: false, variable: '--cs-title' })
const text = Comic_Neue({ subsets: ['latin'], weight: ['400', '700'], adjustFontFallback: false, variable: '--cs-text' })
const noto = Noto_Sans({ weight: ['700', '900'], preload: false, adjustFontFallback: false, variable: '--cs-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['700', '900'], preload: false, adjustFontFallback: false, variable: '--cs-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['700', '900'], preload: false, adjustFontFallback: false, variable: '--cs-hebrew' })
const bengali = Noto_Sans_Bengali({ weight: ['700', '900'], preload: false, adjustFontFallback: false, variable: '--cs-bengali' })

export const fontVars = [title, text, noto, arabic, hebrew, bengali].map((f) => f.variable).join(' ')
