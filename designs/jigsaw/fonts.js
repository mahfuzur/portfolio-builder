// Fraunces letters the name and the headings, Nunito prints the text, Patrick Hand writes on the lid.
import { Fraunces, Nunito, Patrick_Hand } from 'next/font/google'

const letter = Fraunces({ subsets: ['latin'], axes: ['SOFT', 'WONK', 'opsz'], adjustFontFallback: false, variable: '--jg-letter' })
const print = Nunito({ subsets: ['latin'], adjustFontFallback: false, variable: '--jg-print' })
const hand = Patrick_Hand({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--jg-hand' })

export const fonts = [letter, print, hand].map((f) => f.variable).join(' ')
