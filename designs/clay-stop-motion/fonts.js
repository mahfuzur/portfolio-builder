// Fredoka for whatever is pressed into clay, Atkinson Hyperlegible for the paper. The Noto faces write the
// scripts those two lack; their files are fetched only when such letters appear.
import { Atkinson_Hyperlegible, Fredoka, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'

const fredoka = Fredoka({ subsets: ['latin', 'latin-ext'], weight: 'variable', variable: '--csm-press', adjustFontFallback: false })
const atkinson = Atkinson_Hyperlegible({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], variable: '--csm-paper', adjustFontFallback: false })
const noto = Noto_Sans({ subsets: ['cyrillic', 'greek', 'devanagari', 'vietnamese'], weight: 'variable', variable: '--csm-noto', preload: false, adjustFontFallback: false })
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], weight: 'variable', variable: '--csm-arabic', preload: false, adjustFontFallback: false })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], weight: 'variable', variable: '--csm-hebrew', preload: false, adjustFontFallback: false })

export const FONTS = [fredoka, atkinson, noto, arabic, hebrew].map((f) => f.variable).join(' ')
