// Lora for the name and headings, Karla for everything read. Letters they lack use the visitor's own faces.
import { Karla, Lora } from 'next/font/google'

const title = Lora({ subsets: ['latin'], variable: '--fs-title' })
const text = Karla({ subsets: ['latin', 'latin-ext'], variable: '--fs-text' })

export const fonts = `${title.variable} ${text.variable}`
