import { Amiri, Covered_By_Your_Grace, Fjalla_One, Frank_Ruhl_Libre, Oswald, Petrona } from 'next/font/google'

const burned = Fjalla_One({ subsets: ['latin', 'latin-ext'], weight: '400', variable: '--dk-burned', adjustFontFallback: false })
const pencil = Covered_By_Your_Grace({ subsets: ['latin'], weight: '400', variable: '--dk-pencil', adjustFontFallback: false })
const back = Petrona({ subsets: ['latin', 'latin-ext'], variable: '--dk-back', adjustFontFallback: false })
// only fetched when a page has letters in these scripts
const cyrillic = Oswald({ subsets: ['cyrillic'], preload: false, variable: '--dk-cyrillic', adjustFontFallback: false })
const arabic = Amiri({ subsets: ['arabic'], weight: ['400', '700'], preload: false, variable: '--dk-arabic', adjustFontFallback: false })
const hebrew = Frank_Ruhl_Libre({ subsets: ['hebrew'], preload: false, variable: '--dk-hebrew', adjustFontFallback: false })

export const fonts = [burned, pencil, back, cyrillic, arabic, hebrew].map((x) => x.variable).join(' ')
