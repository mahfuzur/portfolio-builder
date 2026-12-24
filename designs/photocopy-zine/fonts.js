// Typed text, marker, and the faces the ransom letters are clipped from.
// The Noto faces carry the scripts those four lack. They are not preloaded,
// so a browser fetches one only when its letters are on the page.
import {
  Abril_Fatface,
  Bungee,
  Noto_Sans,
  Noto_Sans_Arabic,
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
  Noto_Sans_Hebrew,
  Permanent_Marker,
  Special_Elite,
} from 'next/font/google'

const typed = Special_Elite({ subsets: ['latin'], weight: '400', variable: '--pz-typed' })
const marker = Permanent_Marker({ subsets: ['latin'], weight: '400', variable: '--pz-marker' })
const block = Bungee({ subsets: ['latin'], weight: '400', variable: '--pz-block' })
const fat = Abril_Fatface({ subsets: ['latin'], weight: '400', variable: '--pz-fat' })
const noto = Noto_Sans({ weight: ['400', '900'], preload: false, variable: '--pz-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '900'], preload: false, variable: '--pz-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '900'], preload: false, variable: '--pz-hebrew' })
const devanagari = Noto_Sans_Devanagari({ weight: ['400', '900'], preload: false, variable: '--pz-devanagari' })
const bengali = Noto_Sans_Bengali({ weight: ['400', '900'], preload: false, variable: '--pz-bengali' })

export const fontVars = [typed, marker, block, fat, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
