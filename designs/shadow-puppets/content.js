// Turns a résumé into scenes. A scene has a card, a cast, and the pages of its caption.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'education', 'work', 'projects', 'skills', 'contact']
const MOST_CARDS = 10
const WORDS = 45 // on one page of a caption
const LETTERS = 300 // the same, for very long words

// Words that lead to one of the eight places and one of the ten things. The drawing is the only thing they choose.
const PLACE_WORDS = {
  workshop: /studio|workshop|factor|manufact|carpent|joiner|machin|mechanic|engineer|construct|build|craft|print|potter|electric|plumb|industr|works\b/gi,
  school: /school|universit|colleg|teach|educat|kindergart|nursery|academ|tutor|lectur|professor|pupil/gi,
  ward: /hospital|clinic|health|care\b|nurs(?!ery)|medic|doctor|dent|therap|pharma|\bvet/gi,
  shop: /shop\b|store|bak(er|ery)|caf[eé]|coffee|restaurant|kitchen|chef|\bcook|retail|barber|salon|florist|hotel|butcher|grocer/gi,
  office: /office|agency|consult|software|developer|analyst|account|\blaw|legal|manage|design|market|insur|financ|\bdata|digital|partner|bureau/gi,
  glasshouse: /park|garden|farm|landscape|plant(?!er)|botan|forest|ecolog|agricult|grow|flor/gi,
  hall: /museum|galler|librar|theat|council|trust|foundation|govern|ministr|court|civic|city|orchestra|bank|societ/gi,
  depot: /transport|\brail|train(?!ing|er)|harbou?r|\bport\b|shipping|logist|airline|driver|deliver|warehouse|depot|station|freight|courier/gi,
}
const OBJECT_WORDS = {
  bridge: /bridge|walk|\bpath|road|\brail|river|ferry|harbou?r|crossing|network|waterfront|step/gi,
  book: /book|guide|story|press|writ|\bread|magazine|course|atlas|\bmap|journal|librar/gi,
  loaf: /bread|\bbak|food|recipe|kitchen|cook|menu|meal/gi,
  machine: /machin|engine|robot|system|tool|software|\bapp\b|platform|\bdata|\bapi|device|automat|tram|train/gi,
  plant: /garden|\bpark|plant|tree|orchard|green|farm|meadow|seed|forest/gi,
  lamp: /light|lamp|energ|solar|power|night|glass|electric/gi,
  jar: /kiln|\bpot|ceramic|\bjar|craft|vessel|pond|water|rain/gi,
  kite: /play|kite|child|game|festival|\bwind|\bfly/gi,
  bell: /school|alarm|music|sound|event|communit|\bbell|concert/gi,
  model: /hous|build|yard|home|studio|tower|hall|street|town|quarry/gi,
}

// The best match first, then whatever has been used least; two neighbours are never given the same.
function choose(words, texts, taken) {
  const kinds = Object.keys(words)
  const score = (k) => texts.reduce((n, t, i) => n + (t.match(words[k]) || []).length * (i ? 1 : 3), 0)
  const used = (k) => taken.filter((t) => t === k).length
  const last = taken[taken.length - 1]
  return kinds
    .map((k, i) => ({ k, points: score(k) - used(k) * 1.5 - (k === last ? 50 : 0), i: (i - taken.length + kinds.length * 9) % kinds.length }))
    .sort((a, b) => b.points - a.points || a.i - b.i)[0].k
}

const POSE = { workshop: 'work', school: 'raise', ward: 'offer', shop: 'offer', office: 'sit', glasshouse: 'work', hall: 'open', depot: 'raise' }
export const LOOKS_LIKE = {
  workshop: 'a workshop with a saw-tooth roof and a tall chimney',
  school: 'a schoolhouse with a bell tower',
  ward: 'a hospital with rows of lit windows',
  shop: 'a shop with a striped awning',
  office: 'an office tower with a few lights out',
  glasshouse: 'a glasshouse with seedlings inside',
  hall: 'a hall with tall columns',
  depot: 'a station with a clock tower',
  bridge: 'a bridge', book: 'an open book', loaf: 'a loaf', machine: 'a machine with gears', plant: 'a plant in a pot',
  lamp: 'a lamp', jar: 'a jar', kite: 'a kite', bell: 'a bell', model: 'a small model street',
}

const count = (text) => text.split(/\s+/).filter(Boolean).length + (text.match(/[\u2e80-\u9fff\uac00-\ud7af]/g) || []).length / 2

// Fills pages with blocks of text, up to 45 words a page, and breaks long text after a sentence where it can.
// On a phone a page is also no longer than the lines there is room for.
function fill({ link, ...head }, blocks, small) {
  const lines = (b, text) => Math.ceil(text.length / (b.type === 'li' ? 38 : 41)) + 0.15
  const room = small ? Math.max(3, 8.4 - Math.min(2, Math.ceil(head.title.length / 30)) - 0.9 * Math.ceil(head.meta.length / 44)) : 99
  const pages = []
  let tall = 0
  let page = []
  let words = 0
  let letters = 0
  const turn = () => {
    if (page.length) pages.push({ ...head, blocks: page })
    page = []
    words = 0
    letters = 0
    tall = 0
  }
  for (const block of blocks) {
    let rest = block.text
    let first = true
    while (rest) {
      const fits = words + count(rest) <= WORDS && letters + rest.length <= LETTERS && tall + lines(block, rest) <= room
      if (!fits && page.length && (small || count(rest) <= WORDS || words > WORDS * 0.6 || letters > LETTERS * 0.6)) {
        turn()
        continue
      }
      let now = rest
      if (!fits) {
        const all = rest.split(/(\s+)/)
        let end = ''
        let sentence = ''
        for (const w of all) {
          if (words + count(end + w) > WORDS || letters + end.length + w.length > LETTERS || tall + lines(block, end + w) > room) break
          end += w
          if (/[.!?。！？]$/.test(end)) sentence = end
        }
        now = sentence.length > end.length * 0.5 ? sentence : end
        // one endless word, or a script without spaces
        if (!now.trim()) now = [...rest].slice(0, Math.max(40, Math.floor((LETTERS - letters) / (count(rest) > 1 ? 3.4 : 1)))).join('')
      }
      page.push({ ...block, text: now.trim(), more: !first })
      words += count(now)
      tall += lines(block, now)
      letters += now.length
      rest = rest.slice(now.length).trim()
      first = false
      if (rest) turn()
    }
  }
  if (link && tall + 1.1 > room) turn()
  if (page.length || !pages.length || link) pages.push({ ...head, blocks: page, link })
  return pages
}

const prose = (text) => paragraphs(text).map((t) => ({ type: 'p', text: t.replace(/\s+/g, ' ') }))
const items = (list) => list.map((text) => ({ type: 'li', text }))
const join = (list, by = ', ') => list.filter(Boolean).join(by)

export const isRtl = (text) => /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(text)
// Stardos Stencil is cut for western letters only
export const canPierce = (text) => /^[\u0020-\u007e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d]*$/.test(text)

export function build(resume, settings, small) {
  const paginate = (head, blocks) => fill(head, blocks, small)
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? SECTIONS.filter((k) => settings.sections.includes(k)) : SECTIONS
  const shows = (k) => (wanted.length ? wanted : SECTIONS).includes(k)
  const pick = (own, kinds) => (own && Object.hasOwn(kinds, own) ? own : null)
  const now = work.find((w) => !w.endDate) || work[0]
  const scenes = []

  const about = {
    id: 'about',
    card: 'About',
    icon: 'figure',
    pose: 'open',
    scene: 'The figure stands alone in the light of the lamp.',
    pages: [
      ...paginate(
        { title: basics.label || 'About', meta: place(basics.location) },
        basics.summary ? prose(basics.summary) : !basics.label && now ? [{ type: 'p', text: join([now.position, now.name]) }] : []
      ),
      ...(extras.why ? paginate({ title: 'Why this work', meta: '' }, prose(extras.why)) : []),
      ...(extras.how ? paginate({ title: 'How I work', meta: '' }, prose(extras.how)) : []),
      ...(extras.outside || interests.length
        ? paginate({ title: 'Away from work', meta: '' }, extras.outside ? prose(extras.outside) : items(interests.map((i) => join([i.name, i.keywords.join(', ')], ': '))))
        : []),
    ],
  }

  const degree = (e) => join([e.studyType, e.area], ' in ')
  const school = education.length > 0 && {
    id: 'education',
    card: 'Education',
    icon: 'doorway',
    pose: 'look',
    scene: 'A small figure stands in a tall doorway full of light.',
    pages:
      education.length === 1
        ? paginate({ title: degree(education[0]) || education[0].institution, meta: join([degree(education[0]) && education[0].institution, period(education[0].startDate, education[0].endDate)]), link: education[0].url }, [])
        : paginate({ title: 'Education', meta: '' }, items(education.map((e) => join([degree(e), e.institution, period(e.startDate, e.endDate)])))),
  }

  const last = {
    projects: shows('projects') && projects.length + (extras.sideProject.name ? 1 : 0) > 0,
    skills: shows('skills') && skills.length > 0,
    contact: shows('contact') && Boolean(basics.email || basics.url || basics.profiles.length || extras.next),
  }

  // every job is given a place, newest first; what does not fit on a card of its own is an early year
  const taken = []
  const jobs = work.map((w) => {
    const kind = pick(settings?.places?.[w.name], PLACE_WORDS) || choose(PLACE_WORDS, [`${w.name} ${w.position}`, w.summary], taken)
    taken.push(kind)
    const pages = paginate(
      { title: w.position || w.name, meta: join([w.position && w.name, period(w.startDate, w.endDate)]), link: w.url, kind, pose: POSE[kind] },
      [...prose(w.summary), ...items(w.highlights)]
    )
    return { id: 'work', card: w.name, icon: kind, kind, pose: POSE[kind], scene: `The figure beside the house, and the house has become ${LOOKS_LIKE[kind]}.`, pages }
  })
  const room = MOST_CARDS - (shows('about') ? 1 : 0) - (shows('education') && school ? 1 : 0) - Object.values(last).filter(Boolean).length
  const jobCards = jobs.length <= room ? jobs.slice() : jobs.slice(0, room - 1)
  if (jobs.length > room) {
    const early = jobs.slice(room - 1).reverse()
    jobCards.push({ ...early[0], id: 'early', card: 'Early years', icon: 'house', pages: early.flatMap((j) => j.pages), scene: 'The figure beside the house, which changes with every page into another place of work.' })
  }
  const recent = settings?.order === 'recent'
  if (!recent) jobCards.reverse()
  // stage every other job the other way round, so that there is always something to move
  jobCards.forEach((j, i) => (j.swap = i % 2 === 1))

  const held = []
  const thing = (own, texts) => {
    const kind = pick(own, OBJECT_WORDS) || choose(OBJECT_WORDS, texts, held)
    held.push(kind)
    return kind
  }
  const projectPages = [
    ...projects.flatMap((p) =>
      paginate(
        { title: p.name, meta: join([period(p.startDate, p.endDate), ...p.keywords], ' · '), link: p.url, kind: thing(settings?.objects?.[p.name], [p.name, join([p.description, ...p.keywords], ' ')]) },
        [...prose(p.description), ...items(p.highlights)]
      )
    ),
    ...(extras.sideProject.name
      ? paginate(
          { title: extras.sideProject.name, meta: 'Side project', link: extras.sideProject.url, kind: thing(settings?.objects?.[extras.sideProject.name], [extras.sideProject.name, extras.sideProject.description]) },
          prose(extras.sideProject.description)
        )
      : []),
  ]

  const links = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.filter((p) => p.url).map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  const linkPages = []
  const many = small ? 3 : 4
  for (let i = 0; i < links.length; i += many) linkPages.push({ title: 'Get in touch', meta: '', blocks: [], links: links.slice(i, i + many) })

  if (shows('about')) scenes.push(about)
  if (!recent && school && shows('education')) scenes.push(school)
  if (shows('work')) scenes.push(...jobCards)
  if (last.projects)
    scenes.push({ id: 'projects', card: 'Projects', icon: projectPages[0].kind, pose: 'hold', kind: projectPages[0].kind, pages: projectPages, scene: 'The figure holds something up to the light. It changes with every page.' })
  if (last.skills)
    scenes.push({
      id: 'skills',
      card: 'Skills',
      icon: 'tree',
      pose: 'look',
      groups: skills.map((g) => (g.keywords.length ? g.keywords : [g.name])),
      pages: paginate({ title: 'Skills', meta: '' }, items(skills.map((g) => join([g.name, g.keywords.join(', ')], ': ')))),
      scene: 'The figure stands under a tree, and its leaves are cut into words.',
    })
  if (recent && school && shows('education')) scenes.push(school)
  if (last.contact)
    scenes.push({
      id: 'contact',
      card: 'Contact',
      icon: 'post',
      pose: 'reach',
      pages: [...linkPages, ...(extras.next ? paginate({ title: 'What I want next', meta: '' }, prose(extras.next)) : [])],
      scene: 'The figure reaches up to a bird that carries a letter.',
    })
  if (!scenes.length) scenes.push(about)

  // the sentence under the name: the first of the summary
  const opening = paragraphs(basics.summary)[0]?.replace(/\s+/g, ' ') || ''
  const first = opening.match(/^.*?[.!?。！？](?=\s|$)/)?.[0] || opening
  return {
    name: basics.name,
    line: first.length > 150 ? basics.label : first || basics.label,
    rtl: isRtl(basics.name),
    pierced: canPierce(basics.name),
    scenes,
  }
}
