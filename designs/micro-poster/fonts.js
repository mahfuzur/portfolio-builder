import { Big_Shoulders, Inter } from 'next/font/google'

// The brief's Big Shoulders Display is now one size on the optical axis of Big Shoulders; the stylesheet asks for it.
const head = Big_Shoulders({ subsets: ['latin', 'latin-ext'], axes: ['opsz'], variable: '--mp-head', adjustFontFallback: false })
const body = Inter({ subsets: ['latin'], weight: 'variable', adjustFontFallback: false, variable: '--mp-body' })

export const fontVars = `${head.variable} ${body.variable}`
