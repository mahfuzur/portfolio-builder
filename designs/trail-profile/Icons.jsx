// The pictograms, in line work of two weights. Each stands on the point 0,0 and is about 30 units high.
// Classes: a = the strong line, b = the fine line, both filled with paper where the shape is closed.
export function Glyph({ kind, side, s }) {
  if (kind === 'hut')
    return (
      <>
        <path className={s.a} d="M-13 0V-13H13V0Z" />
        <path className={s.a} d="M-18-11L0-27L18-11" />
        <path className={s.a} d="M8-20V-28H12V-16.500" />
        <path className={s.b} d="M-4 0V-9H4V0M-13-4H-4M4-4H13M-13-8.500H-4M4-8.500H13" />
      </>
    )
  if (kind === 'cairn' || kind === 'more')
    return (
      <>
        <path className={s.a} d="M-14-1C-15-6-9-9-1-8.500C8-9 15-6 14-1C12 1-12 1-14-1Z" />
        <path className={s.a} d="M-9-9C-11-13-5-16 1-15.500C8-16 11-13 9-9C5-7.500-6-7.500-9-9Z" />
        <path className={s.a} d="M-5-16C-6-20-2-23 1-22.500C5-22.500 7-19 5-16C2-15-3-15-5-16Z" />
        <path className={s.b} d="M-8-3H1M-3-11H4" />
        {kind === 'more' && <path className={s.a} d="M12-24V-14M7-19H17" />}
        {side && <path className={s.b} d="M1-23V-31L8-29L1-27" />}
      </>
    )
  if (kind === 'spring')
    return (
      <>
        <path className={s.water} d="M0-27C6-19 9-15 9-10.500A9 9 0 0 1-9-10.500C-9-15-6-19 0-27Z" />
        <path className={s.waterLine} d="M-4.500-10A4.500 4.500 0 0 0 0-5.500" />
        <path className={s.waterLine} d="M-15 3C-10-1-6 5 0 2C6-1 9 5 15 1" />
      </>
    )
  if (kind === 'ahead')
    return (
      <>
        <path className={s.a} d="M-1 0V-30" />
        <path className={s.a} d="M-8-29H11L17-23.500L11-18H-8Z" />
        <path className={s.b} d="M-4-23.500H8" strokeDasharray="3 2.500" />
      </>
    )
  if (kind === 'register')
    return (
      <>
        <path className={s.a} d="M0 0V-13" />
        <path className={s.a} d="M-12-13V-25H12V-13Z" />
        <path className={s.a} d="M-15-24L-11-30H11L15-24Z" />
        <path className={s.b} d="M-7-20.500H7M-7-17H3" />
      </>
    )
  // the signpost, small: used on a phone and in the key
  return (
    <>
      <path className={s.a} d="M0 0V-33" />
      <path className={s.a} d="M-9-31H13L18-26L13-21H-9Z" />
      <path className={s.a} d="M-9-19H9V-11H-9Z" />
      <path className={s.b} d="M-5-26H10M-5-15H5" />
    </>
  )
}

// The marker: a red pin with a walker in it, its point on the line.
export function Pin({ s }) {
  return (
    <svg viewBox="-20 -48 40 50" className={s.pinArt} aria-hidden="true">
      <path className={s.pinBody} d="M0 0C-4-8-17-16-17-29A17 17 0 0 1 17-29C17-16 4-8 0 0Z" />
      <g className={s.pinMan}>
        <circle cx="1.500" cy="-39" r="2.900" />
        <path d="M0-34.500L-1.500-26L3-21.500L4-16.500M-1.500-26L-3.500-21L-7-17.500M.5-33L5-29L8-29.500" />
        <path className={s.pack} d="M-3-34L-6-33L-6.500-27L-3.500-27Z" />
        <path className={s.pole} d="M8-31L10.500-17" />
      </g>
    </svg>
  )
}

export function Arrow({ back }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={back ? 'M20 12H4M10 6L4 12L10 18' : 'M4 12H20M14 6L20 12L14 18'} />
    </svg>
  )
}
