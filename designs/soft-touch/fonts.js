// Quicksand labels the controls, Nunito Sans writes inside the wells. The other three are rounded faces for scripts
// those two lack; a browser fetches their files only when their letters are on the page.
import { Baloo_Bhaijaan_2, Nunito, Nunito_Sans, Quicksand, Varela_Round } from 'next/font/google'

// no stand-in font after the first two: it would have Arabic and Hebrew letters of its own and win over the rounded ones
const label = Quicksand({ subsets: ['latin'], adjustFontFallback: false, variable: '--st-label' })
const text = Nunito_Sans({ subsets: ['latin'], adjustFontFallback: false, variable: '--st-text' })
const cyrillic = Nunito({ subsets: ['cyrillic'], preload: false, adjustFontFallback: false, variable: '--st-cyrillic' })
const arabic = Baloo_Bhaijaan_2({ subsets: ['arabic'], preload: false, adjustFontFallback: false, variable: '--st-arabic' })
const hebrew = Varela_Round({ subsets: ['hebrew'], weight: '400', preload: false, adjustFontFallback: false, variable: '--st-hebrew' })

export const fonts = [label, text, cyrillic, arabic, hebrew].map((f) => f.variable).join(' ')
