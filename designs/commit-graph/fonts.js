import { Geist_Mono, Sora } from 'next/font/google'

// The brief asks for Commit Mono, which next/font/google does not offer. Geist Mono is the closest open face it has.
// The automatic fallback is off: it is a local Arial, and letters neither face has should go to the visitor's own sans-serif.
const mono = Geist_Mono({ subsets: ['latin'], adjustFontFallback: false, variable: '--cg-mono' })
const sora = Sora({ subsets: ['latin'], adjustFontFallback: false, variable: '--cg-sora' })

export const fonts = `${mono.variable} ${sora.variable}`
