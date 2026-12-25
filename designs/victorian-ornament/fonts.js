// The four faces of the brief, plus Imbue: Old Standard has no condensed weight, and long names need one.
// The Noto faces carry other scripts. They are not preloaded, so a browser fetches one only when its letters
// are on the page. The adjusted fallbacks are off, or they would catch those letters before Noto does.
import { Abril_Fatface, Ewert, Imbue, Noto_Naskh_Arabic, Noto_Serif, Noto_Serif_Bengali, Noto_Serif_Devanagari, Noto_Serif_Hebrew, Old_Standard_TT, Playfair_Display_SC } from 'next/font/google'

const text = Old_Standard_TT({ subsets: ['latin'], weight: ['400', '700'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--vo-text' })
const fat = Abril_Fatface({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--vo-fat' })
const ewert = Ewert({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--vo-ewert' })
const small = Playfair_Display_SC({ subsets: ['latin'], weight: ['400', '700', '900'], adjustFontFallback: false, variable: '--vo-small' })
const slim = Imbue({ subsets: ['latin'], axes: ['opsz'], adjustFontFallback: false, variable: '--vo-slim' })
const noto = Noto_Serif({ preload: false, adjustFontFallback: false, variable: '--vo-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--vo-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--vo-hebrew' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--vo-devanagari' })
const bengali = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--vo-bengali' })

export const fontVars = [text, fat, ewert, small, slim, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
