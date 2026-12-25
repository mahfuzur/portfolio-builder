import { Noto_Sans_Mono, Saira_Condensed, Share_Tech_Mono } from 'next/font/google'

const screen = Share_Tech_Mono({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--os-screen' })
const panel = Saira_Condensed({ subsets: ['latin'], weight: ['500', '700'], variable: '--os-panel', display: 'swap' })
// letters the two above lack; fetched only when a page uses them
const wide = Noto_Sans_Mono({ weight: '400', preload: false, adjustFontFallback: false, variable: '--os-wide' })

export const fonts = `${screen.variable} ${panel.variable} ${wide.variable}`
