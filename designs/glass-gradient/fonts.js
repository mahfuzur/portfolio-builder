import { Figtree, Outfit, Rubik } from 'next/font/google'

// Without next/font's stand-in faces, which would answer for scripts these two lack.
const outfit = Outfit({ subsets: ['latin'], adjustFontFallback: false, variable: '--gg-outfit' })
const figtree = Figtree({ subsets: ['latin'], adjustFontFallback: false, variable: '--gg-figtree' })
// Rounded and geometric like Outfit, with Cyrillic, Hebrew and Arabic letters.
// The browser fetches it only when the page has a letter the other two lack.
const rubik = Rubik({ preload: false, adjustFontFallback: false, variable: '--gg-rubik' })

export const fonts = [outfit, figtree, rubik].map((f) => f.variable).join(' ')
