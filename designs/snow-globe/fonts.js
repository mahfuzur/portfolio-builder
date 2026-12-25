import { DM_Sans, Young_Serif } from 'next/font/google'

// Letters these two lack (Greek, Cyrillic, Arabic, Hebrew, Chinese and so on) come from the visitor's own system faces.
const serif = Young_Serif({ subsets: ['latin', 'latin-ext'], weight: '400', variable: '--sg-serif' })
const sans = DM_Sans({ subsets: ['latin', 'latin-ext'], variable: '--sg-sans' })

export const fonts = `${serif.variable} ${sans.variable}`
