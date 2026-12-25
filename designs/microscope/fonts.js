// Newsreader writes the notes, Barlow Condensed marks the instrument.
import { Barlow_Condensed, Newsreader } from 'next/font/google'

const note = Newsreader({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--ms-note' })
const mark = Barlow_Condensed({ subsets: ['latin'], weight: ['500', '600'], variable: '--ms-mark' })

export const fonts = [note, mark].map((f) => f.variable).join(' ')
