import { Archivo, Literata, Overpass_Mono } from 'next/font/google'

// Archivo is loaded with its width axis, so labels and titles can use its narrow end
const narrow = Archivo({ subsets: ['latin'], axes: ['wdth'], adjustFontFallback: false, variable: '--et-archivo' })
const mono = Overpass_Mono({ subsets: ['latin'], variable: '--et-overpass', adjustFontFallback: false })
const text = Literata({ subsets: ['latin'], axes: ['opsz'], adjustFontFallback: false, variable: '--et-literata' })

export const fonts = `${narrow.variable} ${mono.variable} ${text.variable}`
