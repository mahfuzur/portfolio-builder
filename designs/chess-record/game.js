// The game on the sheet: forty moves, composed for this design and checked move by move with a
// chess rules library. It is no real match, and it stops unfinished, a pawn apart. One line is one
// numbered move, White's then Black's: the move as it is written, then the squares it goes from
// and to. No piece is promoted and no pawn takes in passing, so `play` below need not know how.
const GAME = `
Nf3 g1f3, d5 d7d5
c4 c2c4, dxc4 d5c4
e3 e2e3, Nc6 b8c6
Bxc4 f1c4, e5 e7e5
Nc3 b1c3, Bg4 c8g4
O-O e1g1, Bxf3 g4f3
Qxf3 d1f3, Nf6 g8f6
Bb5 c4b5, Qd6 d8d6
Bxc6+ b5c6, bxc6 b7c6
h3 h2h3, O-O-O e8c8
Rd1 f1d1, Qe6 d6e6
d4 d2d4, e4 e5e4
Qg3 f3g3, Qf5 e6f5
f3 f2f3, exf3 e4f3
gxf3 g2f3, Qg6 f5g6
Ne2 c3e2, Bd6 f8d6
f4 f3f4, Ne4 f6e4
Qg4+ g3g4, f5 f7f5
Qg2 g4g2, a6 a7a6
Bd2 c1d2, Nxd2 e4d2
Rxd2 d1d2, Rde8 d8e8
Rc1 a1c1, Bb4 d6b4
Rd3 d2d3, Re6 e8e6
Qg5 g2g5, Be7 b4e7
Qg3 g5g3, Re8 h8e8
a4 a2a4, Qxg3+ g6g3
Nxg3 e2g3, Rf8 e8f8
Rf1 c1f1, Rg6 e6g6
Kg2 g1g2, h6 h7h6
a5 a4a5, c5 c6c5
Kf2 g2f2, Rf7 f8f7
Rfd1 f1d1, Bh4 e7h4
Rg1 d1g1, Rd6 g6d6
b3 b2b3, Rdd7 d6d7
d5 d4d5, Kb8 c8b8
Rc1 g1c1, Rf6 f7f6
Kf3 f2f3, Bxg3 h4g3
Kxg3 f3g3, Rc6 f6c6
Kh4 g3h4, Rg6 c6g6
Rxc5 c1c5
`

export const PLIES = GAME.trim()
  .split(/,\s*|\n/)
  .map((line) => {
    const [san, squares] = line.trim().split(' ')
    return { san, from: squares.slice(0, 2), to: squares.slice(2) }
  })
export const MOVES = Math.ceil(PLIES.length / 2)

const BACK = 'RNBQKBNR'
const FILES = 'abcdefgh'

// Where every piece stands after each half-move. A piece keeps its place in the list for the
// whole game, so the board can move it instead of drawing it again. `at` is empty once it is taken;
// `taken` is the half-move that took it.
const start = ['w', 'b'].flatMap((side) =>
  [...BACK].flatMap((type, i) => [
    { id: `${side}${type}${i}`, side, type, at: FILES[i] + (side === 'w' ? 1 : 8), taken: 0 },
    { id: `${side}P${i}`, side, type: 'P', at: FILES[i] + (side === 'w' ? 2 : 7), taken: 0 },
  ])
)

function play(pieces, { san, from, to }, ply) {
  const rank = to[1]
  // castling is written as the king's move; the rook crosses over with it
  const rook = !san.startsWith('O') ? null : to[0] === 'g' ? ['h' + rank, 'f' + rank] : ['a' + rank, 'd' + rank]
  return pieces.map((p) => {
    if (p.at === from) return { ...p, at: to }
    if (p.at === to) return { ...p, at: '', taken: ply }
    if (rook && p.at === rook[0]) return { ...p, at: rook[1] }
    return p
  })
}

export const POSITIONS = PLIES.reduce((all, move, i) => [...all, play(all[i], move, i + 1)], [start])

const NAMES = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' }
export const pieceName = (type) => NAMES[type]
export const pieceOf = (san) => (/^[KQRBN]/.test(san) ? san[0] : san.startsWith('O') ? 'K' : 'P')

// "Nxd4+" -> "knight takes on d4, check"
export function inWords({ san, to }) {
  const end = san.includes('+') ? ', check' : ''
  if (san.startsWith('O-O-O')) return `castles on the queen's side${end}`
  if (san.startsWith('O')) return `castles on the king's side${end}`
  const which = san.replace(/[+x]/g, '').match(/^[KQRBN]([a-h]?[1-8]?)[a-h][1-8]$/)?.[1]
  return `${NAMES[pieceOf(san)]}${which ? ` from ${which}` : ''} ${san.includes('x') ? 'takes on' : 'to'} ${to}${end}`
}
