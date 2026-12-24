// The only ornaments on the sheet. All are drawn in ink and hidden from screen readers.
const art = { 'aria-hidden': true, focusable: false }

export const Star = ({ className }) => (
  <svg {...art} className={className} viewBox="0 0 20 20" fill="currentColor">
    <path d="M10 .8l2.7 6 6.5.7-4.9 4.3 1.4 6.4L10 14.9l-5.7 3.3 1.4-6.4L.8 7.5l6.5-.7z" />
  </svg>
)

export const Bullet = ({ className }) => (
  <svg {...art} className={className} viewBox="0 0 20 20" fill="currentColor">
    <circle cx="10" cy="10" r="6.4" />
  </svg>
)

// a pointing hand in a cuff
export const Hand = ({ className }) => (
  <svg {...art} className={className} viewBox="0 0 60 30" fill="currentColor">
    <path d="M1 5.5h8.5v21H1z" />
    <path d="M12 8c4.5-.6 7-3.8 11.5-5C28 1.8 33.5 3 37 6.3l18.5.5c4.3.2 4.3 6.2 0 6.3L40.5 13c3.6.9 3.5 5.3.1 5.9 2.7 1.1 2.3 4.9-.9 5.2 1.7 1.5.7 4.3-2.2 4.3H25c-5 0-8.3-2.7-13-3.2z" />
    <path d="M27 12.3c3.5 1.6 8 1.3 13 .8M30.5 18.7h9.5M30.5 24h8.5" fill="none" stroke="var(--sheet)" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
)

export const Cross = ({ className }) => (
  <svg {...art} className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.6">
    <path d="M4.5 4.5l11 11M15.5 4.5l-11 11" />
  </svg>
)
