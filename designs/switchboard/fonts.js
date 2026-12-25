// Special Elite for the typed strips, Josefin Sans for the plate and the bank headings, Lora for the stories.
// Noto Sans writes the scripts those three lack; its files are fetched only when their letters appear.
// next/font's own stand-ins are off: they are cut from Arial, which would take those scripts before Noto does.
import { Josefin_Sans, Lora, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Hebrew, Special_Elite } from 'next/font/google'

const typed = Special_Elite({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--sb-typed' })
const plate = Josefin_Sans({ subsets: ['latin'], weight: ['400', '600', '700'], adjustFontFallback: false, variable: '--sb-plate' })
const story = Lora({ subsets: ['latin'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--sb-story' })
const noto = Noto_Sans({ weight: ['400', '700', '900'], preload: false, adjustFontFallback: false, variable: '--sb-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '700', '900'], preload: false, adjustFontFallback: false, variable: '--sb-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '700', '900'], preload: false, adjustFontFallback: false, variable: '--sb-hebrew' })
const bengali = Noto_Sans_Bengali({ weight: ['400', '700', '900'], preload: false, adjustFontFallback: false, variable: '--sb-bengali' })
const devanagari = Noto_Sans_Devanagari({ weight: ['400', '700', '900'], preload: false, adjustFontFallback: false, variable: '--sb-devanagari' })

export const fonts = [typed, plate, story, noto, arabic, hebrew, bengali, devanagari].map((f) => f.variable).join(' ')
