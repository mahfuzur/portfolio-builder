// Turns a résumé into a house. Nothing here draws anything: it decides which rooms exist, what stands in
// them, what is said when a thing is examined, and which line of fact goes into the notebook.
//
// Text is a list of parts: a plain string is the narrator speaking, { b } is a name from the résumé in
// bright letters, { t } is résumé text in the ordinary colour, { a, href } is a link, { beat } is a pause.
// Text is grouped into blocks: { kind: 'para' | 'quote' | 'points' | 'links' | 'note' | ... }.
import { host, paragraphs, period as years, place, plainUrl } from '../../lib/format'

const para = (...parts) => ({ kind: 'para', parts: parts.flat().filter((p) => p !== '' && p !== null && p !== undefined) })
// a line that introduces what follows, so the two are never told on different pages
const lead = (...parts) => ({ ...para(...parts), leads: true })
const quote = (text) => ({ kind: 'quote', parts: ['“', { t: text }, '”'] })
const b = (text) => ({ b: text })
// word joiners keep a pair of years on one line
const period = (start, end) => years(start, end).replace('–', '\u2060–\u2060')

const WORDS = 'no one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')
export const number = (n) => WORDS[n] || String(n)
const some = (n, one, many) => `${number(n)} ${n === 1 ? one : many}`
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`)
const capital = (text) => text.replace(/^./, (c) => c.toUpperCase())
const stop = (text) => (/[.!?…。！？؟]["”’)]*$/.test(text) ? '' : '.')

/* ---------- long text ---------- */

const LONGEST = 420 // characters in one paragraph
const PAGE = 640 // characters told before "continue" is offered

// Splits a very long paragraph at the ends of sentences, or between words when there are none.
function shorter(text) {
  if (text.length <= LONGEST) return [text]
  const out = []
  let line = ''
  const pieces = (text.match(/[^.!?。！？؟]+[.!?。！？؟]*\s*/gu) || [text]).flatMap((s) => (s.length <= LONGEST ? [s] : s.match(/\S+\s*/gu) || [s]))
  for (const s of pieces) {
    if (line && (line + s).length > LONGEST) {
      out.push(line.trim())
      line = ''
    }
    line += s
  }
  if (line.trim()) out.push(line.trim())
  return out
}
const quotes = (text) => paragraphs(text).flatMap(shorter).map(quote)

// The first sentence, for the notebook and the title page.
export function sentence(text, most = 170) {
  const first = paragraphs(text)[0] || ''
  const s = (first.match(/^.*?[.!?。！？؟](?=\s|$)/su) || [first])[0].trim()
  if (s.length <= most) return s
  return s.slice(0, most).replace(/\s+\S*$/, '') + '…'
}

const lengthOf = (block) =>
  block.kind === 'points' || block.kind === 'links' ? block.items.join(' ').length : (block.parts || []).reduce((n, p) => n + (typeof p === 'string' ? p : p.b || p.t || p.a || '').length, 0)

// Long lists are cut into short ones so that "continue" can fall between them.
function points(items) {
  const out = []
  let group = []
  let size = 0
  for (const item of items) {
    if (group.length && size + item.length > PAGE * 0.7) {
      out.push({ kind: 'points', items: group })
      group = []
      size = 0
    }
    group.push(item)
    size += item.length
  }
  if (group.length) out.push({ kind: 'points', items: group })
  return out
}

function pages(blocks) {
  const out = [[]]
  let size = 0
  for (const block of blocks) {
    const n = lengthOf(block)
    const page = out[out.length - 1]
    if (page.length > 0 && size + n > PAGE) {
      out.push(page.length > 1 && page[page.length - 1].leads ? [page.pop()] : [])
      size = 0
    }
    out[out.length - 1].push(block)
    size += n
  }
  return out
}

/* ---------- right-to-left ---------- */

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/gu
export function isRtl(resume) {
  const text = [resume.basics.name, resume.basics.label, resume.basics.summary, ...resume.work.map((w) => w.position)].join('')
  const right = (text.match(RTL) || []).length
  return right > (text.match(/\p{L}/gu) || []).length / 2
}

/* ---------- the rooms ---------- */

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']

// What a piece of work is kept in. The wrapping says nothing about what is inside: the label does.
const KEPT = [
  ['Open the box marked ', 'You open the box marked '],
  ['Untie the parcel marked ', 'You untie the string around the parcel marked '],
  ['Lift the lid of the tin marked ', 'You lift the lid of the tin marked '],
  ['Unroll the paper marked ', 'You unroll the paper marked '],
  ['Unlatch the case marked ', 'You unlatch the case marked '],
  ['Unfold the cloth marked ', 'You unfold the cloth marked '],
  ['Slide open the drawer marked ', 'You slide open the drawer marked '],
]

const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')
const line = (...facts) => facts.filter(Boolean).join(', ')

export function house(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const on = (k) => wanted.includes(k)
  const rtl = isRtl(resume)
  // the map is mirrored for a right-to-left story, so west and east change places
  const west = rtl ? 'east' : 'west'
  const east = rtl ? 'west' : 'east'
  const name = basics.name
  const where = place(basics.location)
  const rooms = {}

  /* hallway: about */
  const outside = extras.outside || interests.map((i) => i.name).join(', ')
  const account = [...quotes(basics.summary), ...(extras.why ? [lead('Lower down, in smaller letters, is the reason for all of it:'), ...quotes(extras.why)] : [])]
  const hall = []
  hall.push({
    id: 'coat',
    label: ['Examine the coat on its peg'],
    blocks: [
      para('The name tape in the collar says ', b(name), '.', ...(on('about') && basics.label ? [' Under it, in the same stitching: ', b(basics.label), stop(basics.label)] : []), ...(on('about') && where ? [' The ticket in the breast pocket is for ', b(where), stop(where)] : [])),
      ...(on('about') && outside ? [lead('In the other pocket is a folded page about life outside work.'), ...quotes(outside)] : [para('The other pockets are empty.')]),
    ],
    notes: on('about') ? [line(basics.label, where) || (outside && `Outside work: ${sentence(outside)}`)].filter(Boolean).map((text) => ({ text })) : [],
  })
  if (on('about') && account.length)
    hall.push({
      id: 'note',
      label: ['Read the note in the frame'],
      blocks: [lead('It is handwritten, and signed ', b(name), '.'), ...account],
      notes: [{ text: sentence(basics.summary || extras.why) }],
    })
  if (on('about') && extras.next)
    hall.push({
      id: 'postcard',
      label: ['Turn over the postcard by the mirror'],
      blocks: [lead('The front is blank. On the back is what comes next.'), ...quotes(extras.next)],
      notes: [{ text: `Next: ${sentence(extras.next)}` }],
    })

  /* study: experience */
  if (on('experience') && work.length) {
    const n = work.length
    const open = work[0].startDate && !work[0].endDate
    rooms.study = {
      name: 'Study',
      said: 'in the study',
      go: [`Go ${west} to the study`],
      seenFrom: `To the ${west}, a door stands open on a study.`,
      enter: [
        para(
          n === 1
            ? 'You are in a small study: a chair, a lamp, and a short shelf with a single diary on it.'
            : `You are in a study: a chair, a lamp, and a shelf of ${number(n)} diaries, one for each job. They stand in order, the newest nearest your hand.`,
          open ? (n === 1 ? ' Its last pages are still being written.' : ' That one is still being written.') : ''
        ),
      ],
      back: [`Go ${east} to the hallway`],
      more: ['Look along the shelf for older diaries', 'Return to the newest diaries'],
      moved: ['You run a finger along the shelf to the older diaries.', 'You go back to the newest end of the shelf.'],
      items: work.map((w, i) => {
        const when = period(w.startDate, w.endDate)
        const bare = !w.summary && !w.highlights.length
        return {
          id: `job-${i}`,
          label: [n === 1 ? 'Open the diary: ' : 'Open the diary for ', b(w.name), when && `, ${when}`],
          blocks: [
            para('The spine says ', b(w.name), when ? `, ${when}.` : '.', ...(w.position ? [' Inside the cover is the title that went with it: ', b(w.position), stop(w.position)] : []), bare ? ' The pages after that keep their own counsel.' : ''),
            ...quotes(w.summary),
            ...(w.highlights.length ? [lead(capital(some(w.highlights.length, 'entry has been underlined:', 'entries have been underlined:'))), ...points(w.highlights)] : []),
            ...(w.url ? [{ kind: 'links', lead: 'On the back cover is an address:', items: [plainUrl(w.url)], links: [{ text: plainUrl(w.url), href: w.url }] }] : []),
          ],
          notes: [{ text: line(w.position, w.name, when) }],
        }
      }),
    }
  }

  /* workshop: projects, how the work is done, a side project */
  const side = extras.sideProject
  if (on('projects') && (projects.length || side.name || extras.how)) {
    const n = projects.length
    rooms.workshop = {
      name: 'Workshop',
      said: 'in the workshop',
      go: ['Go north to the workshop'],
      seenFrom: 'North is a workshop with its lamp lit.',
      enter: [
        para(
          'You are in a workshop. ',
          n === 0 ? 'The long bench has been cleared.' : n === 1 ? 'One finished piece of work waits on the long bench, labelled.' : `On the long bench, wrapped or boxed and each with its label, are ${number(n)} pieces of work.`,
          extras.how ? ' A card is pinned to the wall above.' : '',
          side.name ? ' Something smaller sits on the windowsill, apart from the rest.' : ''
        ),
      ],
      back: ['Go south to the hallway'],
      more: ['Look further along the bench', 'Return to the near end of the bench'],
      moved: ['You move along the bench.', 'You walk back to the near end of the bench.'],
      items: [
        ...projects.map((p, i) => {
          const when = period(p.startDate, p.endDate)
          const [label, act] = KEPT[i % KEPT.length]
          const bare = !p.description && !p.highlights.length
          return {
            id: `project-${i}`,
            label: [label, b(p.name)],
            blocks: [
              para(act, b(p.name), '.', when ? ` The label is dated ${when}.` : '', bare ? ' It is what the label says, and no more is written down.' : ''),
              ...quotes(p.description),
              ...(p.highlights.length ? [lead('Tucked in beside it, on a slip of paper:'), ...points(p.highlights)] : []),
              ...(p.keywords.length ? [para('Pencilled on the underside: ', { t: p.keywords.join(', ') }, '.')] : []),
              ...(p.url ? [{ kind: 'links', lead: 'The label gives an address:', items: [plainUrl(p.url)], links: [{ text: plainUrl(p.url), href: p.url }] }] : []),
            ],
            notes: [{ text: `${line(p.name, when)}${p.highlights[0] || p.description ? `: ${sentence(p.highlights[0] || p.description)}` : ''}` }],
          }
        }),
        ...(extras.how
          ? [{ id: 'how', label: ['Read the card pinned above the bench'], blocks: [lead('It says how the work gets done.'), ...quotes(extras.how)], notes: [{ text: `Way of working: ${sentence(extras.how)}` }] }]
          : []),
        ...(side.name
          ? [
              {
                id: 'side',
                label: ['Examine the small thing on the windowsill'],
                blocks: [
                  para('This one was made for its own sake. A tag calls it ', b(side.name), stop(side.name)),
                  ...quotes(side.description),
                  ...(side.url ? [{ kind: 'links', lead: 'The other side of the tag has an address:', items: [plainUrl(side.url)], links: [{ text: plainUrl(side.url), href: side.url }] }] : []),
                ],
                notes: [{ text: `Side project, ${side.name}${side.description ? `: ${sentence(side.description)}` : ''}` }],
              },
            ]
          : []),
      ],
    }
  }

  /* tool cupboard: skills */
  if (on('skills') && skills.length) {
    const n = skills.length
    rooms.cupboard = {
      name: 'Cupboard',
      said: 'at the tool cupboard',
      go: [`Go ${east} to the tool cupboard`],
      seenFrom: `A tool cupboard takes up the whole ${east} wall.`,
      enter: [para(`You are at the tool cupboard, which is taller than you are. It has ${some(n, 'door', 'doors')}, ${n === 1 ? 'with a painted label' : 'each with a painted label'}. The hinges look well oiled.`)],
      back: ['Step back into the hallway'],
      more: ['Try the next row of doors', 'Return to the first row of doors'],
      moved: ['You move on to the next row of doors.', 'You go back to the first row of doors.'],
      items: skills.map((k, i) => ({
        id: `skill-${i}`,
        label: ['Open the door marked ', b(k.name)],
        blocks: k.keywords.length
          ? [para('The door marked ', b(k.name), ` swings open. On ${k.keywords.length === 1 ? 'the shelf, labelled' : 'the shelves, each in its place and labelled'}:`), ...points(k.keywords)]
          : [para('The door marked ', b(k.name), ' swings open on a single deep shelf. The label on the door is the only one it needs.')],
        notes: [{ text: k.keywords.length ? `${k.name}: ${k.keywords.join(', ')}` : k.name }],
      })),
    }
  }

  /* attic: education */
  if (on('education') && education.length) {
    const n = education.length
    rooms.attic = {
      name: 'Attic',
      said: 'in the attic',
      go: ['Climb the ladder to the attic'],
      seenFrom: 'A ladder goes up to the attic.',
      enter: [para(`You are in the attic, where there is just room to stand. Under the skylight is a trunk of certificates and school books, ${n === 1 ? 'with one bundle left in it' : `sorted into ${number(n)} bundles`}.`)],
      back: ['Climb down to the hallway'],
      more: ['Dig deeper in the trunk', 'Return to the top of the trunk'],
      moved: ['You dig deeper in the trunk.', 'You go back to the top of the trunk.'],
      items: education.map((e, i) => {
        const when = period(e.startDate, e.endDate)
        const what = degree(e)
        const done = Boolean(what && e.endDate)
        return {
          id: `school-${i}`,
          label: [done ? 'Unroll the certificate from ' : 'Open the school books from ', b(e.institution)],
          blocks: [
            done
              ? para('The certificate reads: ', b(what), '. It was given by ', b(e.institution), when ? ` for the ${when.includes('–') ? 'years' : 'year'} ${when}.` : '.')
              : para('The books are stamped ', b(e.institution), when ? `, ${when}.` : '.', ...(what ? [' The subject on the covers is ', b(what), '.'] : [])),
            ...(e.url ? [{ kind: 'links', lead: 'The stamp includes an address:', items: [plainUrl(e.url)], links: [{ text: plainUrl(e.url), href: e.url }] }] : []),
          ],
          notes: [{ text: line(what, e.institution, when) }],
        }
      }),
    }
  }

  /* telephone table: contact */
  const contact = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  if (on('contact') && contact.length)
    rooms.telephone = {
      name: 'Telephone',
      said: 'at the telephone table',
      go: ['Go south to the telephone table'],
      seenFrom: 'South, by the front door, is a telephone table.',
      enter: [para('You are at the telephone table by the front door. The telephone is the heavy kind, with a cord. The address book beside it has one name in it.')],
      back: ['Go north, back up the hallway'],
      items: [
        {
          id: 'receiver',
          label: ['Lift the receiver'],
          blocks: [
            {
              kind: 'links',
              lead: contact.length === 1 ? 'The line hums, and a voice reads out one way to reach ' : `The line hums, and a voice reads out ${number(contact.length)} ways to reach `,
              who: name,
              items: contact.map((c) => c.label + c.text),
              links: contact,
            },
          ],
          notes: contact.map((c) => ({ text: `${c.label}: ${c.text}`, href: c.href })),
        },
      ],
    }

  const doors = Object.keys(rooms)
  const things = ['a coat hangs on its peg', hall.some((i) => i.id === 'note') && 'a note hangs in a frame', hall.some((i) => i.id === 'postcard') && 'a postcard is tucked behind the mirror'].filter(Boolean)
  const view = para(`${capital(list(things))}. `, doors.length ? doors.map((d) => rooms[d].seenFrom).join(' ') : 'There are no other rooms, so everything is here.')
  rooms.hallway = {
    name: 'Hallway',
    said: 'in the hallway',
    opening: [para('You are standing in a hallway, and the house around it is the working life of ', { beat: 900 }, b(name), stop(name)), view],
    enter: [para('You are in the hallway.'), view],
    items: hall,
  }

  // every thing gets its story cut into pages, and every room its exits
  for (const id of ['hallway', ...doors]) {
    const room = rooms[id]
    room.id = id
    room.items = room.items.map((item) => ({ ...item, room: id, pages: pages(item.blocks) }))
    room.exits = id === 'hallway' ? doors.map((to) => ({ to, label: rooms[to].go })) : [{ to: 'hallway', label: room.back }]
    // nine numbered lines at most: the exits, the things, and one line to see more things when they do not all fit
    const free = 9 - room.exits.length
    const per = room.items.length <= free ? free : free - 1
    room.shelves = []
    for (let i = 0; i < room.items.length; i += per) room.shelves.push(room.items.slice(i, i + per))
  }

  const summary = on('about') ? sentence(basics.summary, 220) : ''
  return {
    name,
    rtl,
    rooms,
    order: ['hallway', ...doors],
    total: Object.values(rooms).reduce((n, r) => n + r.items.length, 0),
    title: { name, label: line(basics.label, where), sentence: summary },
  }
}
