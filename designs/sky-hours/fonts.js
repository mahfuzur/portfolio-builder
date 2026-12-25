import { Spectral, Work_Sans } from 'next/font/google'

const text = Spectral({ subsets: ['latin', 'latin-ext'], weight: ['300', '400', '500'], style: ['normal'], variable: '--sh-text' })
const small = Work_Sans({ subsets: ['latin', 'latin-ext'], variable: '--sh-small' })

export const fonts = `${text.variable} ${small.variable}`
