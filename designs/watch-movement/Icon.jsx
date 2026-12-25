// Six small marks for the row under the watch on a phone, where there is no room for names.
const MARKS = {
  about: 'M12 3a9 9 0 1 0 .01 0M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9',
  experience: 'M12 2.5a9.5 9.5 0 1 0 .01 0M12 7a5 5 0 1 0 .01 0M12 2.5V7M20.2 16.8L16.3 14.5M3.8 16.8L7.7 14.5',
  projects: 'M12 6a6 6 0 1 0 .01 0M12 2.5V6M12 18v3.5M2.5 12H6M18 12h3.5M5.3 5.3l2.5 2.5M16.2 16.2l2.5 2.5M18.7 5.3l-2.5 2.5M7.8 16.2l-2.5 2.5',
  skills: 'M7 4h10l4 5.5L12 21 3 9.5zM3 9.5h18M12 21L8.3 9.5 12 4l3.7 5.5z',
  education: 'M12 12c1.4-1.6 3.4.2 2.6 2.1-1 2.5-5.2 2-5.9-1C7.7 9 11.5 6.3 14.9 7.7c4 1.7 4.4 7 1.3 9.8-3.7 3.3-10 1.7-11.8-3C2.6 9.5 5.6 4 11 3',
  contact: 'M8.5 3.5h7v8.5h-7zM6.5 3.5h11M10.8 3.5v8.5M13.2 3.5v8.5M10.5 12v3h3v-3M4 21a8 8 0 0 1 16 0',
}

export default function Icon({ part }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={MARKS[part]} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
