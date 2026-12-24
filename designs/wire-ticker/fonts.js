// Anonymous Pro prints the dispatches, Overpass Mono the slugs and codes. The other faces carry
// scripts those two lack; they are not preloaded, so a browser fetches one only when it is needed.
// No metric-matched fallbacks: they are built on Arial, which would answer before the next face could.
import { Anonymous_Pro, Cousine, Noto_Sans_Arabic, Noto_Sans_Mono, Overpass_Mono } from 'next/font/google'

const copy = Anonymous_Pro({ subsets: ['latin'], weight: ['400', '700'], adjustFontFallback: false, variable: '--wt-copy' })
const code = Overpass_Mono({ subsets: ['latin'], weight: ['500', '700'], adjustFontFallback: false, variable: '--wt-code' })
const wide = Noto_Sans_Mono({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--wt-wide' })
const hebrew = Cousine({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--wt-hebrew' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--wt-arabic' })

export const fontVars = [copy, code, wide, hebrew, arabic].map((f) => f.variable).join(' ')
