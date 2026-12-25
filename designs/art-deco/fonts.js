import { Noto_Kufi_Arabic, Noto_Sans_Hebrew, Poiret_One, Raleway } from 'next/font/google'

const poiret = Poiret_One({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--ad-poiret' })
const raleway = Raleway({ subsets: ['latin'], weight: ['400', '600'], adjustFontFallback: false, variable: '--ad-raleway' })
// (Without next/font's stand-in faces, which would answer for scripts these lack.)
// Neither face has Arabic or Hebrew letters. These stand in, and the browser
// fetches one only when the page has a letter that needs it.
const kufi = Noto_Kufi_Arabic({ weight: ['400', '600'], preload: false, variable: '--ad-kufi' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '600'], preload: false, variable: '--ad-hebrew' })

export const fonts = [poiret, raleway, kufi, hebrew].map((f) => f.variable).join(' ')
