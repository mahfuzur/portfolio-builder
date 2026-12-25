// The two things lying about on the table. Drawn here, so nothing has to be fetched.

export const Mug = ({ className }) => (
  <svg className={className} viewBox="0 0 230 220" aria-hidden="true">
    <defs>
      <linearGradient id="rc-mug" x1="0" x2="1">
        <stop offset="0" stopColor="#d9d3c4" />
        <stop offset=".22" stopColor="#fdfaf2" />
        <stop offset=".62" stopColor="#f7f2e6" />
        <stop offset="1" stopColor="#c6c0b2" />
      </linearGradient>
      <linearGradient id="rc-mug-in" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c3bdae" />
        <stop offset="1" stopColor="#efeade" />
      </linearGradient>
      <radialGradient id="rc-mug-sh">
        <stop offset=".55" stopColor="#5b4024" stopOpacity=".38" />
        <stop offset="1" stopColor="#5b4024" stopOpacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx="138" cy="190" rx="92" ry="28" fill="url(#rc-mug-sh)" />
    <path d="M62 78C16 70 8 104 20 128c10 20 32 26 48 22" fill="none" stroke="#a9a293" strokeWidth="18" strokeLinecap="round" />
    <path d="M62 78C16 70 8 104 20 128c10 20 32 26 48 22" fill="none" stroke="#f4efe3" strokeWidth="15" strokeLinecap="round" />
    <path d="M58 48c0 60 4 104 10 136 4 15 32 24 62 24s58-9 62-24c6-32 10-76 10-136z" fill="url(#rc-mug)" />
    <ellipse cx="130" cy="48" rx="72" ry="23" fill="url(#rc-mug-in)" stroke="var(--enamel)" strokeWidth="6" />
    <path d="M72 55c10 11 32 17 58 17s48-6 58-17c-12-8-34-12-58-12s-46 4-58 12z" fill="#8a5a34" />
    <path d="M84 53c14-5 30-7 46-7" fill="none" stroke="#b98a5e" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M178 170c5-3 9 1 7 6s-8 7-10 3 0-7 3-9z" fill="#3a3a44" stroke="#fff" strokeWidth="2.5" />
  </svg>
)

export const Pencil = ({ className }) => (
  <svg className={className} viewBox="0 0 300 34" aria-hidden="true">
    <path d="M10 26h270l10-6v8l-12 6H20z" fill="#5b4024" opacity=".2" />
    <path d="M30 6h222v18H30z" fill="var(--rule)" />
    <path d="M30 6h222v5H30z" fill="#fff" opacity=".25" />
    <path d="M30 18h222v6H30z" fill="#2c2a33" opacity=".18" />
    <path d="M252 6l34 9-34 9z" fill="#ecd3a4" />
    <path d="M276 12.300l10 2.700-10 2.700z" fill="var(--ink)" />
    <path d="M16 6h14v18H16z" fill="#c9c4b8" />
    <path d="M19 6v18M24 6v18" stroke="#8f8a80" strokeWidth="1.500" />
    <path d="M16 6H9q-5 0-5 9t5 9h7z" fill="#e8a79c" />
  </svg>
)

// the one place where the enamel has come off
export const Chip = ({ className }) => (
  <svg className={className} viewBox="0 0 46 30" aria-hidden="true">
    <path d="M3 0h37c4 6 1 11-6 13-5 1-5 8-11 12-7 5-13-1-13-7C10 11 1 9 3 0z" fill="#fffdf6" />
    <path d="M8 0h27c2 4-1 7-6 8-5 1-6 8-10 11-4 2-7-1-6-5C14 8 7 6 8 0z" fill="#3a3843" />
    <path d="M12 0h16c0 3-3 4-6 5" fill="none" stroke="#6b5a52" strokeWidth="2" />
  </svg>
)
