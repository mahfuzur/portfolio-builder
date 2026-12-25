import { Marcellus, Noto_Naskh_Arabic, Noto_Serif, Noto_Serif_Bengali, Noto_Serif_Devanagari, Noto_Serif_Hebrew, Vollkorn } from 'next/font/google'

const title = Marcellus({ subsets: ['latin'], weight: '400', variable: '--lt-title', display: 'swap' })
const text = Vollkorn({ subsets: ['latin'], variable: '--lt-text', display: 'swap' })

// for letters the two faces above do not have; a browser fetches these only when a page needs them
const noto = Noto_Serif({ preload: false, adjustFontFallback: false, variable: '--lt-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--lt-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--lt-hebrew' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--lt-devanagari' })
const bengali = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--lt-bengali' })

export const fonts = [title, text, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
