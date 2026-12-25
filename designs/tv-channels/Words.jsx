// A double-barrelled name stays on one line where it can: "Ann-Marie" is not cut after "Ann-".
export const unbroken = (name, longest) =>
  name.split(/(\s+)/).map((w, i) =>
    w.includes('-') && w.length <= longest ? (
      <span key={i} style={{ whiteSpace: 'nowrap' }}>
        {w}
      </span>
    ) : (
      w
    )
  )
