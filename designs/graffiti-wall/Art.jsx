// The can in the visitor's hand, the cans in the crate, and the small signs on the controls.

export function Can({ color }) {
  return (
    <svg viewBox="0 0 70 170" width="70" height="170">
      <path d="M12 66q0-22 23-24 23 2 23 24z" fill="#8f9296" stroke="#16161a" strokeWidth="3" />
      <path d="M20 62q0-14 13-16" fill="none" stroke="#e9ebed" strokeWidth="4" strokeLinecap="round" />
      <path d="M9 66h52v92q0 8-8 8H17q-8 0-8-8z" fill={color} stroke="#16161a" strokeWidth="3" />
      <path d="M9 88h52v40H9z" fill="#fff8e6" stroke="#16161a" strokeWidth="2.5" />
      <path d="M35 91c4 7 11 12 11 20a11 11 0 01-22 0c0-8 7-13 11-20z" fill={color} stroke="#16161a" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M17 72v88" stroke="#fff" strokeOpacity=".5" strokeWidth="5" strokeLinecap="round" />
      <path d="M53 70v94" stroke="#000" strokeOpacity=".18" strokeWidth="9" />
      <path d="M8 66h54" stroke="#16161a" strokeWidth="4" strokeLinecap="round" />
      <path d="M26 42V25q0-6 6-6h9q5 0 5 6v17z" fill="#16161a" />
      <path d="M22 24q0-9 9-9h9q8 0 8 9v6H22z" fill={color} stroke="#16161a" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="26" cy="23" r="2.6" fill="#16161a" />
    </svg>
  )
}

// a can standing in the crate, seen from the shoulder up
export function Cap({ color }) {
  return (
    <svg viewBox="0 0 48 60" width="48" height="60" aria-hidden="true">
      <path d="M5 60V37q0-14 19-16 19 2 19 16v23z" fill="#a3a6aa" stroke="#16161a" strokeWidth="2.5" />
      <path d="M11 56V38q0-9 9-11" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M4 46h40v16H4z" fill={color} stroke="#16161a" strokeWidth="2.5" />
      <path d="M13 22V11q0-7 7-7h8q7 0 7 7v11z" fill={color} stroke="#16161a" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M18 18v-6q0-3 3-3" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

export function Sign({ kind }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      {kind === 'spray' ? (
        <>
          <path d="M9 11q0-3 4-3t4 3v10H9zM11 8V5h4v3M9 14h8" />
          <path d="M6.5 5.5h.01M3.5 3.5h.01M3.5 7.5h.01" strokeWidth="2.6" />
        </>
      ) : (
        <path d="M8 12V6.2a1.5 1.5 0 013 0V11 4.7a1.5 1.5 0 013 0V11 6a1.5 1.5 0 013 0v7.5c0 4-2.3 6.7-5.7 6.7-2.7 0-4.1-1.3-5.5-3.8L3.7 13.2c-.8-1.5 1-2.8 2.3-1.5L8 14" />
      )}
    </svg>
  )
}
