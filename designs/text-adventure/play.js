// The rules of the story: what can be chosen now, and what each choice says and changes.
// State is plain data and every step is a pure function, so nothing here knows about the page.

export function begin(story) {
  return {
    turn: 0,
    log: story.rooms.hallway.opening.map((block, i) => ({ ...block, id: `0-${i}`, turn: 0 })),
    at: 0, // the block being told; log.length when everything has been told
    room: 'hallway',
    trail: [], // the rooms behind the visitor, for "go back"
    visited: ['hallway'],
    seen: {}, // things examined, by "room/thing"
    notes: [],
    shelf: {}, // which part of a long shelf is in reach, by room
    reading: null, // { item, page } while a long text is open
    notebook: false,
    over: false,
  }
}

const key = (item) => `${item.room}/${item.id}`
const isSeen = (state, item) => Boolean(state.seen[key(item)])
export const unseenIn = (state, room) => room.items.filter((i) => !isSeen(state, i)).length

// The numbered lines, and the ones that are always there.
export function choices(state, story) {
  const room = story.rooms[state.room]
  let main
  if (state.notebook)
    main = [
      { kind: 'away', label: ['Put the notebook away'] },
      { kind: 'print', label: ['Print the notebook'] },
    ]
  else if (state.reading)
    main = [
      { kind: 'continue', label: ['Continue'] },
      { kind: 'leave', label: ['Stop reading'] },
    ]
  else {
    const shelf = state.shelf[room.id] || 0
    main = room.shelves[shelf].map((item) => ({ kind: 'item', item, label: item.label, seen: isSeen(state, item) }))
    if (room.shelves.length > 1) main.push({ kind: 'shelf', label: [room.more[shelf < room.shelves.length - 1 ? 0 : 1]] })
    main.push(...room.exits.map((e) => ({ kind: 'exit', to: e.to, label: e.label, seen: e.to !== 'hallway' && state.visited.includes(e.to) && !unseenIn(state, story.rooms[e.to]) })))
  }
  const n = state.notes.length
  const always = [
    { kind: 'look', key: 'L', label: ['Look around'] },
    { kind: 'back', key: 'B', label: ['Go back'] },
    { kind: 'notebook', key: 'N', label: ['Read notebook'], count: n },
    { kind: 'map', key: 'M', label: ['Look at the map'] },
  ]
  return [...main.map((c, i) => ({ ...c, key: String(i + 1) })), ...always]
}

// The line put in focus first is always the next new thing, so Enter alone walks the whole house.
export function suggested(list, state, story) {
  const room = story.rooms[state.room]
  const find = (test) => list.findIndex(test)
  const tries = [
    find((c) => c.kind === 'away' || c.kind === 'continue'),
    find((c) => c.kind === 'item' && !c.seen),
    unseenIn(state, room) ? find((c) => c.kind === 'shelf') : -1,
    find((c) => c.kind === 'exit' && !c.seen && (c.to !== 'hallway' || !state.over)),
    find((c) => c.kind === 'notebook'),
  ]
  return Math.max(0, tries.find((i) => i >= 0) ?? 0)
}

const say = (...parts) => ({ kind: 'para', parts })
const words = ['', 'One thing here is', 'Two things here are', 'Three things here are', 'Four things here are', 'Five things here are', 'Six things here are', 'Seven things here are', 'Eight things here are', 'Nine things here are']

function enter(state, story, to) {
  const room = story.rooms[to]
  const again = state.visited.includes(to)
  return {
    room: to,
    visited: again ? state.visited : [...state.visited, to],
    shelf: { ...state.shelf, [to]: 0 },
    blocks: [{ kind: 'room', text: room.name }, ...(again ? [say(`You are back ${room.said}.`)] : room.enter)],
  }
}

function examine(state, story, item) {
  const first = !isSeen(state, item)
  const seen = first ? { ...state.seen, [key(item)]: true } : state.seen
  const more = item.pages.length > 1
  const blocks = [...item.pages[0]]
  if (first && item.notes.length) blocks.push({ kind: 'note', notes: item.notes })
  const over = Object.keys(seen).length === story.total
  if (over && !state.over) blocks.push(say('That was the last thing in the house you had not examined. The notebook has all of it now.'))
  return { seen, over, notes: first ? [...state.notes, ...item.notes] : state.notes, reading: more ? { item, page: 0 } : null, blocks }
}

// What a choice changes, with the blocks it tells.
function outcome(state, story, choice) {
  const room = story.rooms[state.room]
  switch (choice.kind) {
    case 'item':
      return examine(state, story, choice.item)
    case 'continue': {
      const { item, page } = state.reading
      const next = page + 1
      return { reading: next < item.pages.length - 1 ? { item, page: next } : null, blocks: item.pages[next] }
    }
    case 'leave':
      return { reading: null, blocks: [say('You put it back where it was.')] }
    case 'shelf': {
      const at = state.shelf[room.id] || 0
      const last = at === room.shelves.length - 1
      return { shelf: { ...state.shelf, [room.id]: last ? 0 : at + 1 }, blocks: [say(room.moved[last ? 1 : 0])] }
    }
    case 'exit':
      return { ...enter(state, story, choice.to), trail: [...state.trail, state.room] }
    case 'back': {
      if (!state.trail.length) return { blocks: [say('There is nothing further back than this. The front door is behind you, and it is not locked.')] }
      return { ...enter(state, story, state.trail[state.trail.length - 1]), trail: state.trail.slice(0, -1) }
    }
    case 'look': {
      const n = unseenIn(state, room)
      return { blocks: [...room.enter, say(n ? `${words[n] || `${n} things here are`} still unexamined.` : 'You have examined everything here.')] }
    }
    case 'notebook':
      return state.notes.length
        ? { notebook: true, blocks: [{ kind: 'notebook', notes: state.notes }] }
        : { blocks: [say('The notebook is empty. Whatever you examine will leave a line in it.')] }
    case 'away':
      return { blocks: [say('You put the notebook back in your pocket.')] }
    case 'map':
      return { blocks: [{ kind: 'map', visited: state.visited, here: state.room, seen: state.seen }] }
    default:
      return { blocks: [] }
  }
}

export function reduce(state, action) {
  if (action.type === 'next') return state.at === action.at ? { ...state, at: state.at + 1 } : state
  if (action.type === 'finish') return { ...state, at: state.log.length }
  if (action.type === 'begin') return begin(action.story)
  if (action.type !== 'choose' || state.at < state.log.length) return state
  const { blocks, ...changes } = outcome(state, action.story, action.choice)
  const turn = state.turn + 1
  const told = [{ kind: 'chosen', parts: action.choice.label, about: action.choice.kind === 'item' }, ...blocks]
  return {
    ...state,
    reading: action.choice.kind === 'look' || action.choice.kind === 'map' ? state.reading : null,
    notebook: false,
    ...changes,
    turn,
    log: [...state.log, ...told.map((block, i) => ({ ...block, id: `${turn}-${i}`, turn }))],
    at: state.log.length,
  }
}
