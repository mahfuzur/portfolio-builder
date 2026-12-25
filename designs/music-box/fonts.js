// Playfair Display is engraved on the lid and heads the notes, Karla prints them.
import { Karla, Playfair_Display } from 'next/font/google'

const plate = Playfair_Display({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--mb-plate' })
const print = Karla({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--mb-print' })

export const fonts = [plate, print].map((f) => f.variable).join(' ')
