import { Abril_Fatface, Cormorant_Garamond } from 'next/font/google'

const abril = Abril_Fatface({ subsets: ['latin'], weight: '400', variable: '--font-placard' })
const cormorant = Cormorant_Garamond({ subsets: ['latin'], weight: ['500', '600', '700'], style: ['normal', 'italic'], variable: '--font-programme' })

export const fonts = `${abril.variable} ${cormorant.variable}`
