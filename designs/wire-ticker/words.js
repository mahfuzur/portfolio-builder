// The few words the wire adds round the résumé's own. The owner can change or translate any of
// them with the `words` setting. {name}, {post}, {time}, {title} and {n} are filled in.
export const WORDS = {
  // ranks
  flash: 'Flash',
  bulletin: 'Bulletin',
  urgent: 'Urgent',
  routine: 'Routine',
  flashNote: 'Ranked first by the person it happened to',
  // what kind of news
  post: 'New post',
  postEnds: 'End of a post',
  project: 'Project',
  school: 'School',
  background: 'Background',
  advisory: 'Advisory',
  // slugs
  service: 'Service message',
  joins: 'Joins {title}',
  leaves: 'Leaves {title}',
  profile: 'Profile',
  next: 'Advance: what comes next',
  skills: 'Skills roundup',
  undated: 'Undated items',
  undatedLine: '{n} without a date',
  notes: 'Note to editors',
  contact: 'All points',
  // sentences
  begins: '{name} begins as {post}.',
  beginsBare: '{name} begins work.',
  ends: '{name} leaves the post of {post}.',
  endsAfter: '{name} leaves the post of {post} after {time}.',
  endsBare: '{name} leaves.',
  still: 'Still in the post.',
  how: 'Working method.',
  outside: 'Off duty.',
  side: 'On the side:',
  email: 'Email',
  website: 'Website',
  // marks
  add1: '1st add',
  add2: '2nd add',
  add3: '3rd add',
  addN: '{n}th add',
  more: 'more follows',
  end: '-30-',
  // the machine
  ready: 'Ready',
  receiving: 'Receiving',
  held: 'Held',
  clear: 'Line clear',
  hold: 'Hold',
  printRest: 'Print the rest now',
  toHead: 'To head',
  openAll: 'Open all {n} older dispatches',
}

// A right-to-left résumé goes without the English sentences, unless its owner supplies them.
export const BARE = {
  joins: '{title}',
  leaves: '{title}',
  begins: '{post}.',
  beginsBare: '',
  ends: '{post}.',
  endsAfter: '{post}.',
  endsBare: '',
  still: '',
  how: '',
  outside: '',
  side: '',
  undatedLine: '',
  flashNote: '',
}

export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, key) => values[key] ?? all)
