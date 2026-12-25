import { Figtree, Fraunces } from 'next/font/google'

// Fraunces without its optical-size axis stays at its text cut, whose thin strokes are still wide enough for birds.
const words = Fraunces({ subsets: ['latin', 'latin-ext'], variable: '--mu-words' })
const text = Figtree({ subsets: ['latin', 'latin-ext'], variable: '--mu-text' })

export const fonts = `${words.variable} ${text.variable}`
