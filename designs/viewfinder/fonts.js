// Chivo Mono is what the finder and the rings say, Newsreader is what the person says.
import { Chivo_Mono, Newsreader, Noto_Naskh_Arabic, Noto_Serif, Noto_Serif_Hebrew } from 'next/font/google'

const mono = Chivo_Mono({ subsets: ['latin', 'latin-ext'], variable: '--vf-mono' })
const serif = Newsreader({ subsets: ['latin', 'latin-ext'], style: ['normal', 'italic'], variable: '--vf-serif' })
// only fetched by the browser when the page has letters in these scripts
const noto = Noto_Serif({ style: ['normal', 'italic'], preload: false, adjustFontFallback: false, variable: '--vf-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--vf-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--vf-hebrew' })

export const fonts = [mono, serif, noto, arabic, hebrew].map((f) => f.variable).join(' ')
