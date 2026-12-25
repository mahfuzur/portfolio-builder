import { Instrument_Serif, Manrope } from 'next/font/google'

const manrope = Manrope({ subsets: ['latin'], variable: '--font-dp-sans' })
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: 'italic', variable: '--font-dp-serif' })

export const fonts = `${manrope.variable} ${serif.variable}`
