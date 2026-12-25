// Julius Sans One is on the glass, Crimson Pro is read through the cloth, Forum is cut into the brass.
import { Crimson_Pro, Forum, Julius_Sans_One } from 'next/font/google'

const glass = Julius_Sans_One({ subsets: ['latin'], weight: '400', variable: '--rd-glass' })
const read = Crimson_Pro({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--rd-read' })
const brass = Forum({ subsets: ['latin'], weight: '400', variable: '--rd-brass' })

export const fonts = [glass, read, brass].map((f) => f.variable).join(' ')
