// Righteous for programme titles, Outfit for captions and the printed listings, Silkscreen for the channel
// number. The Noto Sans families write the scripts those lack: they are not preloaded, so a browser fetches
// one only when its letters are on the page. The usual size-matched stand-ins are off, because they would
// take the other scripts before Noto could.
import { Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Hebrew, Outfit, Righteous, Silkscreen } from 'next/font/google'

const title = Righteous({ subsets: ['latin', 'latin-ext'], weight: '400', adjustFontFallback: false, variable: '--tv-righteous' })
const text = Outfit({ subsets: ['latin'], adjustFontFallback: false, variable: '--tv-outfit' })
const digit = Silkscreen({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--tv-silkscreen' })
const noto = Noto_Sans({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--tv-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--tv-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--tv-hebrew' })
const devanagari = Noto_Sans_Devanagari({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--tv-devanagari' })
const bengali = Noto_Sans_Bengali({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--tv-bengali' })

export const fontVars = [title, text, digit, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
