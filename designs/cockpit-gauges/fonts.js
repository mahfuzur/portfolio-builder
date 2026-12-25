// B612 is on the dials and in the windows, B612 Mono on the drums. Both have Latin letters only,
// so other scripts fall through to Noto Sans, which a browser fetches only when it meets such letters.
import { B612, B612_Mono, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'

const text = B612({ subsets: ['latin'], weight: ['400', '700'], variable: '--cg-b612' })
const mono = B612_Mono({ subsets: ['latin'], weight: ['400', '700'], variable: '--cg-b612-mono' })
const noto = Noto_Sans({ subsets: ['latin-ext', 'cyrillic', 'greek', 'devanagari', 'vietnamese'], preload: false, adjustFontFallback: false, variable: '--cg-noto' })
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], preload: false, adjustFontFallback: false, variable: '--cg-arabic' })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], preload: false, adjustFontFallback: false, variable: '--cg-hebrew' })

export const fonts = [text, mono, noto, arabic, hebrew].map((f) => f.variable).join(' ')
