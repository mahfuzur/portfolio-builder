// Pictograms pushed out of the button in its own colour. Decoration only: the label says the same in words.
const SHAPES = {
  about: (
    <>
      <circle cx="16" cy="10" r="5.6" />
      <path d="M5 27.2c0-6 4.9-9.6 11-9.6s11 3.6 11 9.6c0 .9-.7 1.6-1.6 1.6H6.6c-.9 0-1.6-.7-1.6-1.6Z" />
    </>
  ),
  work: (
    <path
      fillRule="evenodd"
      d="M12.4 4h7.2A3.4 3.4 0 0 1 23 7.4V9h2.4A3.6 3.6 0 0 1 29 12.6v10.8a3.6 3.6 0 0 1-3.6 3.6H6.6A3.6 3.6 0 0 1 3 23.4V12.6A3.6 3.6 0 0 1 6.6 9H9V7.4A3.4 3.4 0 0 1 12.4 4Zm.4 3.2a.6.6 0 0 0-.6.6V9h7.6V7.8a.6.6 0 0 0-.6-.6ZM14 15.4a1.2 1.2 0 0 0-1.2 1.2v2a1.2 1.2 0 0 0 1.2 1.2h4a1.2 1.2 0 0 0 1.2-1.2v-2a1.2 1.2 0 0 0-1.2-1.2Z"
    />
  ),
  projects: (
    <>
      <rect x="4" y="4" width="11" height="11" rx="3.4" />
      <rect x="17.4" y="4" width="11" height="11" rx="5.5" />
      <rect x="4" y="17.4" width="11" height="11" rx="5.5" />
      <rect x="17.4" y="17.4" width="11" height="11" rx="3.4" />
    </>
  ),
  skills: (
    <>
      <rect x="4" y="5" width="24" height="5.6" rx="2.8" />
      <rect x="4" y="13.2" width="17" height="5.6" rx="2.8" />
      <rect x="4" y="21.4" width="21" height="5.6" rx="2.8" />
    </>
  ),
  education: (
    <>
      <path d="M14.5 5.6a3.4 3.4 0 0 1 3 0l11.3 5.2c1.4.7 1.4 2.7 0 3.4l-11.3 5.2a3.4 3.4 0 0 1-3 0L3.2 14.2c-1.4-.7-1.4-2.7 0-3.4Z" />
      <path d="M8 19.2l5.3 2.5a6.4 6.4 0 0 0 5.4 0l5.3-2.5v4.3c0 2.5-3.6 4.3-8 4.3s-8-1.8-8-4.3Z" />
    </>
  ),
  more: (
    <>
      <circle cx="16" cy="16" r="6" />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <rect key={a} x="13.8" y="2.6" width="4.4" height="5.4" rx="2.2" transform={`rotate(${a} 16 16)`} />
      ))}
    </>
  ),
}

export default function Icon({ name, className }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      {SHAPES[name]}
    </svg>
  )
}
