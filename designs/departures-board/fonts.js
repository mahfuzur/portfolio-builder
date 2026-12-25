import { Inter, Noto_Kufi_Arabic, Oswald } from 'next/font/google'

// the flaps and the enamel sign
export const flap = Oswald({ subsets: ['latin', 'latin-ext', 'cyrillic'], weight: 'variable', adjustFontFallback: false, variable: '--db-flap' })
// the calling points and the buttons
export const body = Inter({ subsets: ['latin'], weight: 'variable', adjustFontFallback: false, variable: '--db-body' })
// fetched only when the résumé has Arabic letters in it
export const kufi = Noto_Kufi_Arabic({ weight: ['400', '600'], preload: false, variable: '--db-kufi' })
