import { Azeret_Mono, Sora } from 'next/font/google'

const sans = Sora({ subsets: ['latin', 'latin-ext'], variable: '--to-sans' })
const mono = Azeret_Mono({ subsets: ['latin', 'latin-ext'], variable: '--to-mono' })

export const fonts = `${sans.variable} ${mono.variable}`
