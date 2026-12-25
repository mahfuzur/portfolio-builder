// Every word the till prints by itself. `settings.words` can replace any of them, to translate the
// receipt or to change its voice. {n} is a number.
export const WORDS = {
  education: 'Brought forward',
  message: 'Message from staff',
  work: 'Experience',
  projects: 'Projects',
  side: 'Own brand',
  subtotal: 'Subtotal',
  overlap: 'Less overlap',
  total: 'Total',
  skills: 'Paid with',
  how: 'How it is made',
  outside: 'After hours',
  next: 'On order',
  contact: 'Enquiries',
  email: 'Email',
  website: 'Website',
  thanks: 'Thank you for reading',

  // the Summary receipt
  now: 'Now',
  lately: 'Lately',
  before: 'Before that',
  made: 'Made',
  learned: 'Learned',
  good: 'Good at',
  then: 'Next',
  more: 'and {n} more',

  // time, in the right column and as a screen reader says it
  y: 'Y',
  m: 'M',
  years: '{n} years',
  year: '1 year',
  months: '{n} months',
  month: '1 month',
  underYear: 'under a year',
  minus: 'minus',

  // on the printer
  reprint: 'Reprint',
  asSummary: 'as summary',
  itemised: 'Itemised',
  summary: 'Summary',
  scroll: 'Scroll to feed paper',
  printed: '{n} receipt printed',
}

export const words = (own) => {
  const out = { ...WORDS }
  if (own && typeof own === 'object') for (const k of Object.keys(WORDS)) if (typeof own[k] === 'string' && own[k].trim()) out[k] = own[k].trim()
  return out
}

export const put = (text, n) => text.replace('{n}', n)
