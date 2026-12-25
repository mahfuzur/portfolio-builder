import { Bitter, Courgette, Patrick_Hand } from 'next/font/google'

const name = Courgette({ subsets: ['latin'], weight: '400', variable: '--font-name' })
const read = Bitter({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-read' })
const label = Patrick_Hand({ subsets: ['latin'], weight: '400', variable: '--font-label' })

export const fonts = `${name.variable} ${read.variable} ${label.variable}`
