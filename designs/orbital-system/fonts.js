import { Azeret_Mono, Josefin_Sans, Noto_Naskh_Arabic, Noto_Serif_Hebrew, Spectral } from 'next/font/google'

const label = Josefin_Sans({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--os-josefin' })
const text = Spectral({ subsets: ['latin'], adjustFontFallback: false, weight: ['400', '600'], style: ['normal', 'italic'], variable: '--os-spectral' })
const mono = Azeret_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--os-azeret' })
// only fetched by a browser that meets these scripts
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--os-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--os-hebrew' })

export const fontVars = [label, text, mono, arabic, hebrew].map((f) => f.variable).join(' ')

const other = `${arabic.style.fontFamily}, ${hebrew.style.fontFamily}`
// the same stacks as the stylesheet, for the canvas
export const families = {
  label: `${label.style.fontFamily}, ${other}, sans-serif`,
  text: `${text.style.fontFamily}, ${other}, serif`,
  mono: `${mono.style.fontFamily}, monospace`,
}
