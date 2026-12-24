// Newsreader for the header and the stories, Libre Franklin for the clues, Patrick Hand for the pencil.
// The Noto faces carry scripts those three lack. They are not preloaded: a browser fetches one only
// when its letters are on the page.
import { Libre_Franklin, Newsreader, Noto_Naskh_Arabic, Noto_Serif_Hebrew, Patrick_Hand } from 'next/font/google'

const story = Newsreader({ subsets: ['latin'], style: ['normal', 'italic'], axes: ['opsz'], variable: '--xw-story' })
const clue = Libre_Franklin({ subsets: ['latin'], variable: '--xw-clue' })
const pencil = Patrick_Hand({ subsets: ['latin'], weight: '400', variable: '--xw-pencil' })
const arabic = Noto_Naskh_Arabic({ preload: false, variable: '--xw-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, variable: '--xw-hebrew' })

export const fontVars = [story, clue, pencil, arabic, hebrew].map((f) => f.variable).join(' ')
