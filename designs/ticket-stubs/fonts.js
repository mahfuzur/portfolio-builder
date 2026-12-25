import { Big_Shoulders, Libre_Barcode_39, Noto_Sans, Overpass_Mono } from 'next/font/google'

// Big Shoulders carries the Display cut on its optical size axis; browsers pick it for large type by themselves.
const head = Big_Shoulders({ subsets: ['latin', 'latin-ext'], axes: ['opsz'], variable: '--font-head', adjustFontFallback: false })
const data = Overpass_Mono({ subsets: ['latin', 'latin-ext'], variable: '--font-data', adjustFontFallback: false })
const bars = Libre_Barcode_39({ subsets: ['latin'], weight: '400', variable: '--font-bars', adjustFontFallback: false })
// Condensed letters for Cyrillic, Greek and Devanagari headlines. Fetched only when a page needs one of them.
const noto = Noto_Sans({ subsets: ['cyrillic', 'greek'], axes: ['wdth'], variable: '--font-noto', adjustFontFallback: false, preload: false })

export const fonts = `${head.variable} ${data.variable} ${bars.variable} ${noto.variable}`
