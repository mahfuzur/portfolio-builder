// Josefin Sans is engraved in the collar and heads the window; Crimson Pro is what one reads there.
import { Crimson_Pro, Josefin_Sans } from 'next/font/google'

const head = Josefin_Sans({ subsets: ['latin'], variable: '--ks-head' })
const read = Crimson_Pro({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--ks-read' })

export const fonts = `${head.variable} ${read.variable}`
