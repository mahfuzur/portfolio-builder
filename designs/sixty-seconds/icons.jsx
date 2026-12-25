// The marks on the buttons. All on a 24 grid, solid, one weight.
const icon = (d) =>
  function Icon() {
    return (
      <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true" focusable="false">
        <path d={d} />
      </svg>
    )
  }

export const Play = icon('M7 4v16l13-8z')
export const Pause = icon('M6 4h4v16H6zM14 4h4v16h-4z')
export const Back = icon('M5 5h3v14H5zM20 5v14l-11-7z')
export const Forward = icon('M16 5h3v14h-3zM4 5v14l11-7z')
export const Replay = icon('M12 4.5V1L6.5 5.75 12 10.5V7a5.75 5.75 0 1 1-5.75 5.75h-2.5A8.25 8.25 0 1 0 12 4.5z')
