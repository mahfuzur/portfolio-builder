// Tinos for reading, Comic Neue for the welcome and the page titles, Courier Prime for the counter and the guestbook.
// Comic Neue has Western European letters only: a title with any other letter is set whole in a rounded sans instead
// (see `face` in model.js), Nunito for Latin and Cyrillic, Rubik for Arabic and Hebrew. The spare faces are not
// preloaded, so a browser fetches one only when its letters are on the page. The size-matched Arial that Next would
// put behind each face is left out: it would catch those letters first.
import { Comic_Neue, Courier_Prime, Noto_Naskh_Arabic, Nunito, Rubik, Tinos } from 'next/font/google'

const body = Tinos({ subsets: ['latin'], weight: ['400', '700'], adjustFontFallback: false, variable: '--nh-body' })
const comic = Comic_Neue({ subsets: ['latin'], weight: '700', adjustFontFallback: false, variable: '--nh-comic' })
const typed = Courier_Prime({ subsets: ['latin'], weight: ['400', '700'], adjustFontFallback: false, variable: '--nh-typed' })
const round = Nunito({ weight: '800', preload: false, adjustFontFallback: false, variable: '--nh-round' })
const round2 = Rubik({ weight: '700', preload: false, adjustFontFallback: false, variable: '--nh-round2' })
const naskh = Noto_Naskh_Arabic({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--nh-naskh' })

export const fonts = [body, comic, typed, round, round2, naskh].map((f) => f.variable).join(' ')
