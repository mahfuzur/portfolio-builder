import { Amiri, Bodoni_Moda, Frank_Ruhl_Libre, Oswald, Special_Elite } from 'next/font/google'

const title = Bodoni_Moda({ subsets: ['latin', 'latin-ext'], axes: ['opsz'], variable: '--fn-title', adjustFontFallback: false })
const typed = Special_Elite({ subsets: ['latin'], weight: '400', variable: '--fn-typed', adjustFontFallback: false })
const credit = Oswald({ subsets: ['latin', 'latin-ext'], variable: '--fn-credit', adjustFontFallback: false })
// only fetched when a page has letters in these scripts
const arabic = Amiri({ subsets: ['arabic'], weight: '400', preload: false, variable: '--fn-arabic', adjustFontFallback: false })
const hebrew = Frank_Ruhl_Libre({ subsets: ['hebrew'], weight: '400', preload: false, variable: '--fn-hebrew', adjustFontFallback: false })

export const fonts = [title, typed, credit, arabic, hebrew].map((f) => f.variable).join(' ')
