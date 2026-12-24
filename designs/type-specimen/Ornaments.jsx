// Printer's ornaments, all drawn here. They carry no meaning of their own, so screen readers skip them.

export const Hand = ({ className }) => (
  <svg className={className} viewBox="0 0 68 38" aria-hidden="true" focusable="false">
    <path d="M1 8.5h11v23H1z" fill="currentColor" />
    <path d="M14.5 7.5h5v25h-5z" fill="none" stroke="currentColor" strokeWidth="1.6" />
    <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
      <path d="M19.5 11.5C26 11 28.5 6 34 4.200c4-1.200 7.400.6 6.200 3.300-.8 1.800-3 3.200-4.600 4.500L62 12.800c4 .2 4 6.300 0 6.500l-16.500.4c3.600.4 3.600 5.300.2 5.600 2.600.7 2.200 4.700-1 4.900 1.500 1.200.6 4.200-2.600 4.200H31c-4.500 0-7-2.300-11.500-2.900" />
      <path d="M45.500 19.700H36.200M45.700 25.300H37M44.700 30.200H37.600M35.600 12c-2 1.500-3.300 2.900-4 4.700M60.500 13.100c-1.400 1.200-1.500 2.800-.9 4.200" />
      <path d="M23.500 16.500c1.500 3.500 1.500 7 .3 10.500" strokeWidth="1" />
    </g>
  </svg>
)

export const Pilcrow = ({ className }) => (
  <svg className={className} viewBox="0 0 11 14" aria-hidden="true" focusable="false">
    <path d="M5.600.5H11v1.200H9.600V14H8.300V1.700H7V14H5.700V7.900C2.300 7.900.3 6.500.3 4.200S2.300.5 5.600.5z" fill="currentColor" />
  </svg>
)

// A row of fleurons as wide as the sheet: a vine leaf on a curling stem. Used as a mask, which can be
// stretched a little so that a whole number of them fits, and takes its colour from the page.
const LEAF = `<svg xmlns="http://www.w3.org/2000/svg" width="43" height="24" viewBox="0 0 43 24"><mask id="m"><path d="M20 13C15 21 7 21.500 4.500 17 2.500 13 5.500 9.500 9 10.500 6 7 8.500 2.500 13 3c5 .6 7.500 5 7 10z" fill="#fff"/><path d="M19.500 12.500C16 14.500 12.500 14.500 9 12.800M15.500 13.800c-1 2-2.500 3.400-4.500 4.200M14.800 13.700c-.3-2.500-1.500-4.700-3.300-6.200" stroke="#000" stroke-width=".9" fill="none" stroke-linecap="round"/></mask><path d="M0 0h43v24H0z" mask="url(#m)"/><path d="M20 13c3-4 7-7 11-5.500 3.500 1.500 3 6.500-.5 6.800-2.500.2-3.500-2.800-1.500-4" fill="none" stroke="#000" stroke-width="1.400" stroke-linecap="round"/><circle cx="38.500" cy="12" r="1.400"/></svg>`
const leaves = `url("data:image/svg+xml,${encodeURIComponent(LEAF)}") 0 0 / 43px 24px round`

export const Fleurons = ({ className }) => <div className={className} aria-hidden="true" style={{ WebkitMask: leaves, mask: leaves }} />

// Slightly uneven ink for the largest sizes: fine grain, and broad patches where the roller left less.
export const UnevenInk = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
    <filter id="ts-uneven-ink" x="-3%" y="-10%" width="106%" height="120%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="7" result="grain" />
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -0.9 0 0 1.42" result="grainMask" />
      <feTurbulence type="fractalNoise" baseFrequency="0.018 0.03" numOctaves="2" seed="3" result="patch" />
      <feColorMatrix in="patch" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -0.45 0 0 0 1.2" result="patchMask" />
      <feComposite in="SourceGraphic" in2="grainMask" operator="in" result="printed" />
      <feComposite in="printed" in2="patchMask" operator="in" />
    </filter>
  </svg>
)
