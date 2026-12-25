import { Commissioner, Newsreader, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'

const label = Commissioner({ subsets: ['latin'], variable: '--dv-label' })
const story = Newsreader({ subsets: ['latin'], style: ['normal', 'italic'], axes: ['opsz'], variable: '--dv-story' })
// only fetched by the browser when the résumé has letters the two above do not
const noto = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--dv-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--dv-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--dv-hebrew' })

export const fonts = [label, story, noto, arabic, hebrew].map((f) => f.variable).join(' ')
