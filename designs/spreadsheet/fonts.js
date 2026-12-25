import { Carlito, Inconsolata } from 'next/font/google'

const cells = Carlito({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], variable: '--font-cells', fallback: ['Calibri', 'system-ui', 'sans-serif'] })
const refs = Inconsolata({ subsets: ['latin', 'latin-ext'], weight: 'variable', variable: '--font-refs', fallback: ['ui-monospace', 'monospace'] })

export const fontVars = `${cells.variable} ${refs.variable}`
