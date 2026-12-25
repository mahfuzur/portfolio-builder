import { DM_Mono, DM_Sans, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'

// The automatic fallback is off: it is a local Arial, and letters DM Sans lacks should go to Noto Sans.
const sans = DM_Sans({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--ng-sans' })
const mono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'], adjustFontFallback: false, variable: '--ng-mono' })
// fetched by a visitor's browser only when a text needs them
const noto = Noto_Sans({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--ng-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--ng-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--ng-hebrew' })

export const fonts = [sans, mono, noto, arabic, hebrew].map((f) => f.variable).join(' ')
