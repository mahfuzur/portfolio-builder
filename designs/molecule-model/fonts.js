import { Sometype_Mono, Urbanist } from 'next/font/google'

const sans = Urbanist({ subsets: ['latin', 'latin-ext'], variable: '--mm-sans' })
const mono = Sometype_Mono({ subsets: ['latin', 'latin-ext'], variable: '--mm-mono' })

export const fonts = `${sans.variable} ${mono.variable}`
