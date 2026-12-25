import { Fraunces, Martian_Mono, Nunito_Sans } from 'next/font/google'

// Fraunces without its optical-size axis keeps its sturdier text cut, which still reads when the water bends it.
const title = Fraunces({ subsets: ['latin', 'latin-ext'], variable: '--od-title' })
const text = Nunito_Sans({ subsets: ['latin'], variable: '--od-text' })
const mono = Martian_Mono({ subsets: ['latin'], axes: ['wdth'], variable: '--od-mono' })

export const fonts = `${title.variable} ${text.variable} ${mono.variable}`
