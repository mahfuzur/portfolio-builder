import { Exo_2, Rajdhani, Share_Tech_Mono } from 'next/font/google'

const title = Rajdhani({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--f-title' })
const text = Exo_2({ subsets: ['latin'], variable: '--f-text' })
const label = Share_Tech_Mono({ subsets: ['latin'], weight: '400', variable: '--f-label' })

export const FONTS = [title, text, label].map((f) => f.variable).join(' ')
