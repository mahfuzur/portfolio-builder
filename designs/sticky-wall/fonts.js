// Permanent Marker on the tape, Gochi Hand on the notes, Karla on the few controls.
// Noto Sans writes every script the first two lack; those files are fetched only when their letters are on the page.
import { Gochi_Hand, Karla, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Bengali, Noto_Sans_Hebrew, Permanent_Marker } from 'next/font/google'

const marker = Permanent_Marker({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--sw-marker' })
const hand = Gochi_Hand({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--sw-hand' })
const karla = Karla({ subsets: ['latin'], weight: ['500', '700'], variable: '--sw-karla' })
const noto = Noto_Sans({ weight: ['600', '800'], preload: false, adjustFontFallback: false, variable: '--sw-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['600', '800'], preload: false, adjustFontFallback: false, variable: '--sw-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['600', '800'], preload: false, adjustFontFallback: false, variable: '--sw-hebrew' })
const bengali = Noto_Sans_Bengali({ weight: ['600', '800'], preload: false, adjustFontFallback: false, variable: '--sw-bengali' })

export const fontVars = [marker, hand, karla, noto, arabic, hebrew, bengali].map((f) => f.variable).join(' ')
