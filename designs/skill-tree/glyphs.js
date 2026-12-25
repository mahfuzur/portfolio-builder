// Twenty line drawings on a 24 by 24 field, made for this design, and the words that call for each.
export const GLYPHS = {
  pen: 'M5 19l1.2-4.4L15.8 5a2 2 0 012.9 0l.3.3a2 2 0 010 2.9L9.4 17.8zM13.6 7.2l3.2 3.2M5 21.5h9',
  ruler: 'M3 15.5L15.5 3 21 8.5 8.5 21zM6.8 11.8l2 2M9.6 9l3 3M12.4 6.2l2 2',
  scales: 'M12 4v16M8 20h8M5 7h14M5 7l-3 7h6zM19 7l-3 7h6zM2 14a3 2.6 0 006 0M16 14a3 2.6 0 006 0',
  gear: 'M12 8.6a3.4 3.4 0 100 6.8 3.4 3.4 0 000-6.8zM12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1M12 5.8a6.2 6.2 0 100 12.4 6.2 6.2 0 000-12.4z',
  leaf: 'M12 21.5V11M12 15.5C6.5 15.5 4 12 4 7c5 0 8 2.6 8 8.5zM12 12c0-5 2.6-8.4 8-9 .3 5.6-2.4 9-8 9z',
  drop: 'M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11zM9 14.5a3 3 0 003 3',
  wave: 'M2.5 8.5c3.2-3.6 6.3 3.6 9.5 0s6.3-3.6 9.5 0M2.5 13.5c3.2-3.6 6.3 3.6 9.5 0s6.3-3.6 9.5 0M2.5 18.5c3.2-3.6 6.3 3.6 9.5 0s6.3-3.6 9.5 0',
  block: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  speech: 'M3.5 4.5h12v8.5h-7l-3 3v-3h-2zM18 8.5h2.5V17h-2v3l-3-3H11v-1.5',
  people: 'M8.5 4.5a3 3 0 100 6 3 3 0 000-6zM2.5 19.5c0-4 2.4-6 6-6s6 2 6 6M16 5.2a2.7 2.7 0 010 5.2M17 13.7c2.9.4 4.5 2.4 4.5 5.8',
  eye: 'M2 12c2.8-4.5 6-6.5 10-6.5s7.2 2 10 6.5c-2.8 4.5-6 6.5-10 6.5S4.8 16.5 2 12zM12 8.8a3.2 3.2 0 100 6.4 3.2 3.2 0 000-6.4z',
  book: 'M12 6.5C9.5 4.7 6.5 4.3 3 4.5v13.5c3.5-.2 6.5.2 9 2 2.5-1.8 5.5-2.2 9-2V4.5c-3.5-.2-6.5.2-9 2zM12 6.5V20',
  chart: 'M4 3.5V20h17M8 16.5v-4M12 16.5V8M16 16.5v-6M20 16.5V5',
  code: 'M8 6.5L2.5 12 8 17.5M16 6.5l5.5 5.5-5.5 5.5M13.8 4l-3.6 16',
  hammer: 'M4 5.5h10.5l3 3H20V12h-2.5l-1.5-1.5H4zM8.5 10.5h3.5V21H8.5z',
  lens: 'M10.5 3.5a7 7 0 100 14 7 7 0 000-14zM15.6 15.6L21 21M7 10.5a3.5 3.5 0 013.5-3.5',
  pot: 'M4 10h16v6.5a3.5 3.5 0 01-3.5 3.5h-9A3.5 3.5 0 014 16.5zM2 12.5h2M20 12.5h2M9 7c-1-1.5 1-2.5 0-4M14 7c-1-1.5 1-2.5 0-4',
  coin: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 6.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM12 9.5v5',
  dividers: 'M12 3a2 2 0 100 4 2 2 0 000-4zM11.2 6.9L5.5 21M12.8 6.9L18.5 21M7.4 16.2c3 1.7 6.2 1.7 9.2 0M12 3V1.5',
  house: 'M3.5 11L12 3.5l8.5 7.5M6 9v11h12V9M10 20v-6h4v6',
}

// The first list with a word the name has, or one that starts with it when the entry ends in "*".
const WORDS = [
  ['people', 'people team* lead* manag* mentor* supervis* hiring recruit* communit* coach* collaborat* care nurs* patient* client* customer*'],
  ['code', 'code* coding coder* program* software html css sql api* backend frontend web develop* database*'],
  ['speech', 'speak* present* workshop* hearing* interview* negotiat* language* communicat* listen* support translat* meeting* conversation* teaching facilitat* persuasion rhetoric'],
  ['scales', 'law legal ethic* complian* contract* policy policies polic* regulat* govern* justice audit* balance*'],
  ['ruler', 'cad plan* grading survey* measur* layout* technical spec* draft* tailor* grid*'],
  ['block', 'model* object* 3d prototyp* packag* product* sculpt* structur* modular carton*'],
  ['pen', 'draw* sketch* writ* illustrat* copy* edit* letter* calligraph* hand* paint* script* poe* typograph* author* lettering'],
  ['wave', 'water* sea sail* river* swim* sound audio music* coast* marine wave* signal* radio'],
  ['drop', 'drain* rain* irrigat* chemi* ink* dye* fluid* plumb* clean* hygien*'],
  ['leaf', 'plant* garden* leaf ecolog* ecosystem* botan* landscap* farm* tree* sustainab* environment* green* wildlife forest* nature'],
  ['pot', 'cook* bak* bread* pastr* kitchen* food* recipe* dough* brew* chef* sauce* pottery ceramic* menu*'],
  ['chart', 'data statistic* analy* metric* report* forecast* spreadsheet* growth seo model'],
  ['coin', 'financ* budget* account* sales pric* cost* fundrais* money tax* bookkeep* payroll invoice* cash bank* econom* grant*'],
  ['book', 'read* research* teach* educat* school* histor* librar* curricul* learn* study studies document* knowledge archive*'],
  ['lens', 'test* inspect* investigat* debug* diagnos* quality qa search* detail* forensic* review*'],
  ['eye', 'photo* film* video* visual* observ* light* colour* color* art camera* accessib* vision ux ui'],
  ['hammer', 'build* carpent* wood* construct* repair* site metal* weld* joinery workshop craft* maint* tool* install*'],
  ['house', 'architect* house* hous* interior* hospitality play* room* building* property estate* home* space*'],
  ['gear', 'engineer* mechan* machin* process* operat* automat* devops cloud infrastructure system* electric* logistic* ops hardware'],
  ['dividers', 'design* geometr* map* navigat* brand* composition pattern* strateg*'],
].map(([g, list]) => [g, list.split(' ').map((w) => (w.endsWith('*') ? new RegExp(`^${w.slice(0, -1)}`) : new RegExp(`^${w}$`)))])

// The glyph a name asks for, or nothing. The last word of a name usually says what kind of thing it is, so it is asked first.
export function glyphFor(name) {
  const all = (name.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).slice(0, 8).reverse()
  for (const w of all) for (const [g, tests] of WORDS) if (tests.some((t) => t.test(w))) return g
  return ''
}

// For an area no word fits: plain tools that claim nothing, one after another.
const SPARE = ['dividers', 'ruler', 'block', 'lens', 'gear']
export const spare = (i) => SPARE[i % SPARE.length]
