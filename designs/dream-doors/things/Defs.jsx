// Every gradient the scenes share, in one drawing that is always there: a scene
// at rest is not drawn, and gradients inside it would vanish with it.
const Lin = ({ id, at = '0 0 1 1', stops, ...rest }) => {
  const [x1, y1, x2, y2] = at.split(' ')
  return (
    <linearGradient id={`dd-${id}`} x1={x1} y1={y1} x2={x2} y2={y2} {...rest}>
      {stops.map(([o, c, a], i) => (
        <stop key={i} offset={o} stopColor={c} stopOpacity={a} />
      ))}
    </linearGradient>
  )
}
const Rad = ({ id, stops, ...rest }) => (
  <radialGradient id={`dd-${id}`} {...rest}>
    {stops.map(([o, c, a], i) => (
      <stop key={i} offset={o} stopColor={c} stopOpacity={a} />
    ))}
  </radialGradient>
)

export const Defs = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
    <defs>
      <Lin id="coat" at="0 0 1 0" stops={[[0, '#4c4a80'], [1, '#141336']]} />
      <Lin id="storm" at="0 0 0 1" stops={[[0, '#2b2f5c'], [0.6, '#5a6796'], [1, '#93a6bd']]} />
      <Lin id="noon" at="0 0 0 1" stops={[[0, '#4f9fae'], [0.7, '#b9dcd0'], [1, '#ffeecb']]} />
      {/* fish */}
      <Lin id="fish" gradientUnits="userSpaceOnUse" at="0 -38 0 38" stops={[[0, '#a84a34'], [0.38, '#df7f52'], [0.72, '#f6b98a'], [1, '#ffeed3']]} />
      <Lin id="fin" at="0 0 0 1" stops={[[0, '#b0573a'], [1, '#eda574']]} />
      {/* clock */}
      <Rad id="face" cx="0.36" cy="0.3" r="0.85" stops={[[0, '#fffdf4'], [0.6, '#ffe9c4'], [1, '#e9a986']]} />
      <Rad id="glow" stops={[[0.5, '#fff4d8', 0.55], [1, '#fff4d8', 0]]} />
      <Lin id="rim" stops={[[0, '#fff'], [0.5, '#c9857a'], [1, '#59355a']]} />
      {/* the figure-shaped gap */}
      <Lin id="slab" stops={[[0, '#fff8ea'], [0.45, '#f3d6b4'], [1, '#b98479']]} />
      <Lin id="slabin" stops={[[0, '#7d5468'], [1, '#4a3158']]} />
      <Lin id="cast" at="0 1 0 0" stops={[[0, '#4a2c4f', 0.55], [1, '#7d4a4a', 0.08]]} />
      <Lin id="mound" at="0 0 0 1" stops={[[0, '#f1cb95'], [0.55, '#ebc088'], [1, '#e8ba80', 0]]} />
      <Rad id="ball" cx="0.34" cy="0.28" r="0.85" stops={[[0, '#ff8a63'], [0.35, 'var(--red)'], [1, '#7e1420']]} />
      {/* doors and windows */}
      <Lin id="jamb" stops={[[0, '#fffdf6'], [0.55, '#eccba9'], [1, '#a87470']]} />
      <Lin id="leaf" at="0 0 1 0" stops={[[0, '#3d8486'], [1, '#6fb0ab']]} />
      <Lin id="top" at="0 0 1 0" stops={[[0, '#fffaf0'], [1, '#f2cfae']]} />
      <Lin id="smear" at="0 0 1 0" stops={[[0, '#4a2444', 0.55], [1, '#4a2444', 0]]} />
      <Lin id="brass" stops={[[0, '#ffefc6'], [0.45, '#e0aa62'], [1, '#7a4a38']]} />
      {/* flower */}
      <Lin id="petal" at="0 1 0 0" stops={[[0, '#7e1420'], [0.5, 'var(--red)'], [1, '#ff9a72']]} />
      <Lin id="stem" at="0 0 1 0" stops={[[0, '#5fa394'], [1, '#1e4a52']]} />
      <Rad id="seed" cx="0.34" cy="0.28" r="0.85" stops={[[0, '#f3c98c'], [0.42, '#b06a4a'], [1, '#41204a']]} />
      {/* night */}
      <Lin id="beam" at="0 0 0 1" stops={[[0, '#ffe9bd', 0.42], [1, '#ffd9a0', 0.05]]} />
      <Rad id="pool" stops={[[0, '#ffe2ae', 0.95], [0.6, '#f5b887', 0.6], [1, '#f0a77c', 0]]} />
      <Lin id="steel" stops={[[0, '#f4d3bd'], [0.5, '#8a6a96'], [1, '#2b2358']]} />
      <Lin id="shade" at="0 0 1 0.5" stops={[[0, '#8fc4bd'], [0.4, '#3d7f86'], [1, '#152f52']]} />
      <Rad id="moon" cx="0.42" cy="0.36" r="0.75" stops={[[0, '#fffdf4'], [0.6, '#ffe9c4'], [1, '#dca58d']]} />
      <Rad id="halo" stops={[[0.45, '#ffe9bd', 0.7], [1, '#ffe9bd', 0]]} />
      <Rad id="iris" stops={[[0.3, '#12333f'], [0.55, '#2f8b95'], [0.86, '#8fd0c6'], [1, '#123f4c']]} />
      {/* what shows in an opening when the scenes are stacked and nothing lies beyond */}
      <Lin id="peek-peach" at="0 0 0 1" stops={[[0, '#dd8f7c'], [1, '#fdeccd']]} />
      <Lin id="peek-rose" at="0 0 0 1" stops={[[0, '#c06a68'], [1, '#fbd7a2']]} />
      <Lin id="peek-mauve" at="0 0 0 1" stops={[[0, '#6f4470'], [1, '#f6bd93']]} />
      <Lin id="peek-dusk" at="0 0 0 1" stops={[[0, '#231c50'], [1, '#f3ac7e']]} />
      <Lin id="peek-deep" at="0 0 0 1" stops={[[0, '#14234a'], [1, '#3d4a75']]} />
      <Lin id="peek-night" at="0 0 0 1" stops={[[0, '#0c0d31'], [1, '#6d4a80']]} />
    </defs>
  </svg>
)
