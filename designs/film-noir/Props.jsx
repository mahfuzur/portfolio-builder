// Small things that carry a label: the tools on the desk and the objects on the records room's shelf.
// They are ordinary objects chosen by position. None of them says anything about the person.
const K = '#0c0c0d'
const D = '#2a2a2d'
const M = '#6b6b6e'
const L = '#a9a8a4'
const P = '#ecebe6'

const TOOLS = [
  // fountain pen
  <g key="pen">
    <path d="M48 20q0-12 12-12t12 12v92H48z" fill={D} />
    <path d="M44 112h32v14H44z" fill={L} />
    <path d="M47 126h26l-2 58H49z" fill={P} />
    <path d="M49 184h22L60 230z" fill={L} />
    <path d="M60 200v26" stroke={K} strokeWidth="2.5" />
    <circle cx="60" cy="199" r="3.5" fill={K} />
    <path d="M70 26h7v62h-7z" fill={P} />
  </g>,
  // rule and set square
  <g key="square">
    <path d="M14 226V60l96 166zM36 204h38L36 138z" fill={P} fillRule="evenodd" />
    <path d="M86 6h26v176H86z" fill={L} />
    {Array.from({ length: 16 }, (_, i) => (
      <path key={i} d={`M86 ${14 + i * 11}h${i % 4 ? 8 : 14}`} stroke={K} strokeWidth="2" />
    ))}
  </g>,
  // reading glass
  <g key="glass">
    <circle cx="60" cy="70" r="54" fill={L} />
    <circle cx="60" cy="70" r="44" fill={P} />
    <path d="M30 60a34 34 0 0 1 26-24" stroke={L} strokeWidth="7" fill="none" strokeLinecap="round" />
    <path d="M52 122h16v18H52z" fill={M} />
    <path d="M48 140h24l4 82q-16 12-32 0z" fill={D} />
    <path d="M55 146h5v72h-5z" fill={M} />
  </g>,
  // dividers
  <g key="dividers">
    <path d="M56 6h8v26h-8z" fill={L} />
    <circle cx="60" cy="42" r="15" fill={P} />
    <path d="M52 50L18 224l10-12 36-154zM68 50l34 174-10-12L56 58z" fill={L} />
    <path d="M36 132q24 14 48 0" stroke={P} strokeWidth="5" fill="none" />
    <circle cx="60" cy="42" r="5" fill={K} />
  </g>,
  // pencils
  <g key="pencils">
    <g transform="rotate(-7 60 120)">
      <path d="M30 14h22v170H30z" fill={P} />
      <path d="M37 14h8v170h-8z" fill={L} />
      <path d="M30 184h22l-11 36z" fill={L} />
      <path d="M37 206h8l-4 14z" fill={K} />
    </g>
    <g transform="rotate(9 60 120)">
      <path d="M70 40h22v140H70z" fill={M} />
      <path d="M77 40h8v140h-8z" fill={D} />
      <path d="M70 180h22l-11 36z" fill={P} />
      <path d="M77 202h8l-4 14z" fill={K} />
      <path d="M70 24h22v16H70z" fill={L} />
    </g>
  </g>,
  // date stamp
  <g key="stamp">
    <circle cx="60" cy="36" r="28" fill={D} />
    <circle cx="52" cy="28" r="8" fill={M} />
    <path d="M50 60h20l6 74H44z" fill={M} />
    <path d="M18 134h84v36H18z" fill={L} />
    <path d="M12 170h96v20H12z" fill={P} />
    <path d="M22 206h76M22 218h50" stroke={L} strokeWidth="4" />
  </g>,
  // scissors
  <g key="scissors">
    <path d="M52 128L26 8q26 20 42 112zM68 128L94 8Q68 28 52 120z" fill={P} />
    <circle cx="60" cy="122" r="6" fill={K} />
    <path d="M50 130q-34 8-34 48 4 40 24 40t22-44q-2-30-2-40zM70 130q34 8 34 48-4 40-24 40t-22-44q2-30 2-40z" fill={L} />
    <ellipse cx="38" cy="182" rx="11" ry="24" fill="#38383b" />
    <ellipse cx="82" cy="182" rx="11" ry="24" fill="#38383b" />
  </g>,
  // keys on a ring
  <g key="keys">
    <circle cx="60" cy="44" r="32" stroke={P} strokeWidth="7" fill="none" />
    <path d="M44 72h12v124H44zM56 160h18v10H56zM56 180h14v10H56z" fill={L} transform="rotate(8 50 72)" />
    <path d="M64 72h12v136H64zM76 168h16v10H76zM76 190h20v10H76z" fill={P} transform="rotate(-9 70 72)" />
  </g>,
]

// Objects stand on the line y=200.
const OBJECTS = [
  // carton with a lid
  <g key="carton">
    <path d="M16 70h168v130H16z" fill={L} />
    <path d="M8 46h184v34H8z" fill={P} />
    <path d="M78 104h44v18H78z" fill={K} />
    <path d="M16 80h168v8H16z" fill={M} />
  </g>,
  // drawing tubes
  <g key="tubes">
    <path d="M30 26h38v174H30z" fill={L} transform="rotate(-7 49 200)" />
    <path d="M30 14h38v20H30z" fill={D} transform="rotate(-7 49 200)" />
    <path d="M82 4h42v196H82z" fill={P} />
    <path d="M82-8h42v22H82zM82 184h42v16H82z" fill={M} />
    <path d="M132 50h34v150h-34z" fill={M} transform="rotate(8 149 200)" />
    <path d="M132 38h34v20h-34z" fill={P} transform="rotate(8 149 200)" />
  </g>,
  // ledgers
  <g key="ledgers">
    <path d="M14 160h164v40H14z" fill={D} />
    <path d="M22 168h156v24H22z" fill={P} />
    <path d="M26 118h158v42H26z" fill={M} />
    <path d="M34 126h150v26H34z" fill={P} />
    <path d="M18 84h146v34H18z" fill={L} />
    <path d="M26 91h138v20H26z" fill={P} />
    <path d="M60 60h110v24H60z" fill={D} transform="rotate(-3 60 84)" />
  </g>,
  // parcel with string
  <g key="parcel">
    <path d="M20 62h160v138H20z" fill={L} />
    <path d="M20 62l22-14h160l-22 14z" fill={P} />
    <path d="M180 62l22-14v132l-22 20z" fill={M} />
    <path d="M92 62h7v138h-7zM20 124h160v7H20zM92 62l24-14h7L99 62z" fill={K} />
    <path d="M70 100h52v34H70z" fill={P} />
    <path d="M77 111h38M77 121h26" stroke={M} strokeWidth="4" />
  </g>,
  // wireless
  <g key="wireless">
    <path d="M12 92q0-34 34-34h108q34 0 34 34v108H12z" fill={M} />
    <path d="M28 96q0-22 22-22h40v110H28z" fill={D} />
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <path key={i} d={`M34 ${92 + i * 16}h50`} stroke={L} strokeWidth="6" />
    ))}
    <circle cx="136" cy="108" r="30" fill={P} />
    <path d="M136 108l16-18" stroke={K} strokeWidth="4" />
    <circle cx="116" cy="166" r="12" fill={L} />
    <circle cx="156" cy="166" r="12" fill={L} />
  </g>,
  // suitcase
  <g key="suitcase">
    <path d="M70 78V56q0-14 14-14h32q14 0 14 14v22h-12V58q0-4-4-4H86q-4 0-4 4v20z" fill={P} />
    <path d="M8 76h184v124H8z" fill={L} />
    <path d="M8 118h184v8H8z" fill={D} />
    <path d="M40 76h20v124H40zM140 76h20v124h-20z" fill={M} />
    <path d="M42 112h16v22H42zM142 112h16v22h-16z" fill={P} />
  </g>,
  // film cans
  <g key="cans">
    {[0, 1, 2, 3].map((i) => (
      <g key={i} transform={`translate(${[0, 10, -4, 8][i]} ${-i * 34})`}>
        <path d="M22 168h150v32H22z" fill={i % 2 ? P : L} />
        <path d="M18 168h158v9H18z" fill={i % 2 ? L : P} />
        <path d="M74 182h46v12H74z" fill={i % 2 ? D : K} />
      </g>
    ))}
  </g>,
  // typewriter
  <g key="typewriter">
    <path d="M58 10h84v70H58z" fill={P} />
    <path d="M68 26h60M68 40h46M68 54h54" stroke={M} strokeWidth="4" />
    <path d="M18 70h164v20H18z" fill={L} />
    <path d="M40 90h120l14 58H26z" fill={D} />
    <path d="M26 148h148l16 52H10z" fill={M} />
    {[0, 1, 2].map((r) =>
      Array.from({ length: 9 }, (_, c) => <circle key={`${r}${c}`} cx={36 + c * 16 - r * 3 + (c > 4 ? r * 1.2 : 0)} cy={158 + r * 14} r="5" fill={P} />)
    )}
  </g>,
  // jars
  <g key="jars">
    <path d="M22 84q0-12 12-12h50q12 0 12 12v116H22z" fill={L} />
    <path d="M30 118h58v74H30z" fill={P} />
    <path d="M28 54h62v18H28z" fill={D} />
    <path d="M108 118q0-10 10-10h54q10 0 10 10v82h-74z" fill={M} />
    <path d="M116 152h58v40h-58z" fill={L} />
    <path d="M114 90h62v18h-62z" fill={P} />
  </g>,
]

export const Tool = ({ n }) => (
  <svg viewBox="0 0 120 236" aria-hidden="true" focusable="false">
    {TOOLS[n % TOOLS.length]}
  </svg>
)

export const Thing = ({ n }) => (
  <svg viewBox="0 -10 200 210" aria-hidden="true" focusable="false">
    {OBJECTS[n % OBJECTS.length]}
  </svg>
)

// One bay of steel shelving behind an object: boxes above and below, different in every bay.
export const Bay = ({ n }) => {
  const some = (k) => {
    const x = Math.sin((n + 3) * 91.7 + k * 47.3) * 9973
    return x - Math.floor(x)
  }
  const row = (y, h, k) => {
    const out = []
    let x = 24
    for (let i = 0; x < 330 && i < 9; i++) {
      const w = 34 + some(k + i) * 62
      const t = h * (0.55 + some(k + i + 20) * 0.45)
      if (x + w > 336) break
      out.push(
        <g key={i}>
          <rect x={x} y={y - t} width={w} height={t} fill={some(k + i + 40) > 0.5 ? D : '#3a3a3d'} />
          <rect x={x + w * 0.25} y={y - t * 0.7} width={w * 0.5} height="12" fill={M} />
        </g>
      )
      x += w + 4 + some(k + i + 60) * 14
    }
    return out
  }
  return (
    <svg viewBox="0 0 360 700" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <rect width="360" height="700" fill="#161618" />
      {row(150, 120, 1)}
      {row(690, 130, 100)}
      <path d="M0 150h360v14H0zM0 540h360v18H0z" fill={L} />
      <path d="M0 164h360v6H0zM0 558h360v8H0z" fill={K} />
      <path d="M-8 0h16v700H-8zM352 0h16v700h-16z" fill={M} />
    </svg>
  )
}
