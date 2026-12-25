import { Chivo_Mono, Karla, Marcellus } from 'next/font/google'

const names = Marcellus({ subsets: ['latin', 'latin-ext'], weight: '400', variable: '--st-names' })
const text = Karla({ subsets: ['latin', 'latin-ext'], variable: '--st-text' })
const years = Chivo_Mono({ subsets: ['latin'], weight: ['400'], variable: '--st-years' })

export const fonts = [names, text, years].map((f) => f.variable).join(' ')
