// Every built design, in the order the gallery shows them.
// To add one: make designs/<slug>/ with index.jsx and design.json, then add a line here.
import dynamic from 'next/dynamic'
import consoleInfo from './console/design.json'
import consolePreview from './console/preview.webp'

export const DESIGNS = [
  { ...consoleInfo, preview: consolePreview, Component: dynamic(() => import('./console')) },
]

export const findDesign = (slug) => DESIGNS.find((d) => d.slug === slug)
