// Permanent Marker is the felt-tip, Shadows Into Light Two the handwriting on the backs, Mulish the longer text.
// Scripts the two pens lack are set in the reader's own rounded system face (see .round in print.module.css).
import { Mulish, Permanent_Marker, Shadows_Into_Light_Two } from 'next/font/google'

const marker = Permanent_Marker({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--ip-marker' })
const hand = Shadows_Into_Light_Two({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--ip-hand' })
const plain = Mulish({ subsets: ['latin'], weight: ['400', '700'], adjustFontFallback: false, variable: '--ip-plain' })

export const fonts = [marker, hand, plain].map((f) => f.variable).join(' ')
