// EB Garamond sets the name and everything that is read, Jost the small spaced capitals. Letters neither of
// them has fall to the serif the visitor's own system uses for that script, as the brief asks.
import { EB_Garamond, Jost } from 'next/font/google'

const text = EB_Garamond({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--fc-garamond' })
const label = Jost({ subsets: ['latin'], variable: '--fc-jost' })

export const fontVars = `${text.variable} ${label.variable}`
