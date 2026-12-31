import { describe, expect, it } from 'vitest'
import {
  type Game,
  type Player,
  ROWS,
  ROW_BULL,
  ROW_DOUBLE,
  ROW_TRIPLE,
  addPlayer,
  canHit,
  derive,
  hit,
  hitNeedsPick,
  movePlayer,
  newGame,
  nextTurn,
  pickOptions,
  pointsFor,
  ranking,
  rematch,
  removePlayer,
  restart,
  setTurn,
  undo,
} from './rules'

const p = (id: string): Player => ({ id, name: id.toUpperCase(), color: '#fff' })
const game = (...ids: string[]) => newGame(ids.map(p))

/** Applies taps for one player. */
function taps(g: Game, id: string, row: number, n = 1, pick?: number): Game {
  for (let i = 0; i < n; i++) g = hit(g, id, row, pick)
  return g
}

/** Closes every row for a player. */
function closeAll(g: Game, id: string, except: number[] = []): Game {
  ROWS.forEach((_, row) => {
    if (!except.includes(row)) g = taps(g, id, row, 3)
  })
  return g
}

describe('marks', () => {
  it('adds a mark per tap up to three', () => {
    let g = game('a', 'b')
    g = taps(g, 'a', 0, 2)
    expect(derive(g).byId.a.marks[0]).toBe(2)
    g = taps(g, 'a', 0)
    expect(derive(g).byId.a.marks[0]).toBe(3)
    expect(derive(g).byId.a.points).toBe(0)
    expect(derive(g).byId.b.points).toBe(0)
  })

  it('T and D marks do not need a pick while the row is open', () => {
    const g = game('a', 'b')
    expect(hitNeedsPick(g, 'a', ROW_TRIPLE)).toBe(false)
    const g2 = taps(g, 'a', ROW_TRIPLE)
    expect(derive(g2).byId.a.marks[ROW_TRIPLE]).toBe(1)
  })
})

describe('scoring', () => {
  it('gives the row value to players who have not closed it', () => {
    let g = game('a', 'b', 'c')
    g = taps(g, 'a', 0, 3)
    g = taps(g, 'c', 0, 3)
    g = taps(g, 'a', 0) // closed for a: b gets 20, c has closed
    const s = derive(g)
    expect(s.byId.a.points).toBe(0)
    expect(s.byId.b.points).toBe(20)
    expect(s.byId.c.points).toBe(0)
    expect(s.lastScore).toEqual({ actionIndex: 6, points: 20, playerIds: ['b'] })
  })

  it.each([
    [1, 19],
    [6, 14],
  ])('row %i gives %i', (row, pts) => {
    let g = game('a', 'b')
    g = taps(g, 'a', row, 4)
    expect(derive(g).byId.b.points).toBe(pts)
  })

  it('bull gives 25', () => {
    let g = game('a', 'b')
    g = taps(g, 'a', ROW_BULL, 4)
    expect(derive(g).byId.b.points).toBe(25)
  })

  it('triple on a closed row needs a pick and gives 3x', () => {
    let g = game('a', 'b')
    g = taps(g, 'a', ROW_TRIPLE, 3)
    expect(hitNeedsPick(g, 'a', ROW_TRIPLE)).toBe(true)
    expect(() => hit(g, 'a', ROW_TRIPLE)).toThrow()
    g = hit(g, 'a', ROW_TRIPLE, 19)
    expect(derive(g).byId.b.points).toBe(57)
  })

  it('double gives 2x, and bull on D gives 50', () => {
    let g = game('a', 'b')
    g = taps(g, 'a', ROW_DOUBLE, 3)
    g = hit(g, 'a', ROW_DOUBLE, 16)
    expect(derive(g).byId.b.points).toBe(32)
    g = hit(g, 'a', ROW_DOUBLE, 25)
    expect(derive(g).byId.b.points).toBe(82)
  })

  it('rejects invalid picks', () => {
    expect(() => pointsFor(ROW_TRIPLE, 25)).toThrow()
    expect(() => pointsFor(ROW_TRIPLE, 0)).toThrow()
    expect(() => pointsFor(ROW_DOUBLE, 21)).toThrow()
    expect(pickOptions(ROW_TRIPLE)).toHaveLength(20)
    expect(pickOptions(ROW_DOUBLE)).toContain(25)
  })

  it('a cancelled pick records nothing and leaves no state behind', () => {
    let g = game('a', 'b')
    g = taps(g, 'a', ROW_TRIPLE, 3)
    // UI cancels the picker: no hit() call at all. A following double still works normally.
    g = taps(g, 'a', ROW_DOUBLE, 3)
    g = hit(g, 'a', ROW_DOUBLE, 10)
    expect(derive(g).byId.b.points).toBe(20)
  })

  it('does nothing when everyone has closed the row', () => {
    let g = game('a', 'b')
    g = taps(g, 'a', 0, 3)
    g = taps(g, 'b', 0, 3)
    expect(canHit(g, derive(g), 'a', 0)).toBe(false)
    expect(hit(g, 'a', 0)).toBe(g)
    expect(hitNeedsPick(taps(taps(g, 'a', ROW_TRIPLE, 3), 'b', ROW_TRIPLE, 3), 'a', ROW_TRIPLE)).toBe(false)
  })
})

describe('undo', () => {
  it('removes the last action', () => {
    let g = game('a', 'b')
    g = taps(g, 'a', 0, 4)
    expect(derive(g).byId.b.points).toBe(20)
    g = undo(g)
    expect(derive(g).byId.b.points).toBe(0)
    expect(derive(g).byId.a.marks[0]).toBe(3)
  })

  it('undoes a triple pick in one step', () => {
    let g = game('a', 'b')
    g = taps(g, 'a', ROW_TRIPLE, 3)
    g = hit(g, 'a', ROW_TRIPLE, 20)
    g = hit(g, 'a', ROW_TRIPLE, 18)
    expect(derive(g).byId.b.points).toBe(114)
    g = undo(g)
    expect(derive(g).byId.b.points).toBe(60)
    g = undo(g)
    expect(derive(g).byId.b.points).toBe(0)
    expect(derive(g).byId.a.marks[ROW_TRIPLE]).toBe(3)
  })

  it('undoes turn changes', () => {
    let g = game('a', 'b')
    g = nextTurn(g)
    expect(derive(g).currentId).toBe('b')
    g = undo(g)
    expect(derive(g).currentId).toBe('a')
  })

  it('is a no-op on an empty game', () => {
    const g = game('a')
    expect(undo(g)).toBe(g)
  })

  it('undoes a win', () => {
    let g = closeAll(game('a', 'b'), 'a')
    expect(derive(g).winnerId).toBe('a')
    g = undo(g)
    expect(derive(g).winnerId).toBeNull()
  })
})

describe('turns', () => {
  it('starts with the first player and cycles', () => {
    let g = game('a', 'b', 'c')
    expect(derive(g).currentId).toBe('a')
    g = nextTurn(g)
    g = nextTurn(g)
    expect(derive(g).currentId).toBe('c')
    g = nextTurn(g)
    expect(derive(g).currentId).toBe('a')
  })

  it('setTurn to the current player records nothing', () => {
    const g = game('a', 'b')
    expect(setTurn(g, 'a')).toBe(g)
    expect(setTurn(g, 'b').actions).toHaveLength(1)
  })
})

describe('winning', () => {
  it('everyone on 0: closing everything wins', () => {
    const g = closeAll(game('a', 'b'), 'a')
    expect(derive(g).winnerId).toBe('a')
  })

  it('closing everything with more points than someone does not win yet', () => {
    let g = game('a', 'b')
    g = taps(g, 'b', 0, 4) // a gets 20
    g = closeAll(g, 'a', [0])
    g = taps(g, 'a', 0, 3)
    let s = derive(g)
    expect(s.byId.a.points).toBe(20)
    expect(s.winnerId).toBeNull()
    // b gets scored on until they pass a
    g = taps(g, 'a', 1) // 19 -> b
    s = derive(g)
    expect(s.byId.b.points).toBe(19)
    expect(s.winnerId).toBeNull()
    g = taps(g, 'a', 1) // b 38
    expect(derive(g).winnerId).toBe('a')
  })

  it('a tie for lowest goes to whoever closed everything first', () => {
    let g = game('a', 'b', 'c')
    // c gets 20 early, so nobody wins on a clean 0
    g = taps(g, 'a', 0, 3)
    g = taps(g, 'b', 0, 3)
    g = taps(g, 'a', 0) // c: 20
    // a closes everything with 0 while b also has 0 -> a wins immediately (0 <= everyone)
    g = closeAll(g, 'a', [0])
    expect(derive(g).winnerId).toBe('a')
  })

  it('a tie between two fully closed players at the same moment goes to the first closer', () => {
    // a and b both closed with 20 each; c on 10 with all open. c gets scored on and passes both at once.
    let g = game('a', 'b', 'c')
    g = taps(g, 'c', 0, 4) // a, b: 20
    g = taps(g, 'c', 4, 3) // c closes 16
    g = closeAll(g, 'a', [4])
    g = taps(g, 'a', 4, 3) // a closes all last row: 16
    g = closeAll(g, 'b', [4])
    g = taps(g, 'b', 4, 3) // b closes all
    let s = derive(g)
    expect(s.byId.a.points).toBe(20)
    expect(s.byId.b.points).toBe(20)
    expect(s.byId.c.points).toBe(0)
    expect(s.winnerId).toBeNull()
    expect(s.byId.a.closedAt! < s.byId.b.closedAt!).toBe(true)
    g = hit(g, 'a', ROW_BULL) // c: 25 -> a and b tie on 20, both closed
    s = derive(g)
    expect(s.byId.c.points).toBe(25)
    expect(s.winnerId).toBe('a')
  })

  it('no more hits after a win', () => {
    let g = closeAll(game('a', 'b'), 'a')
    const after = hit(g, 'b', 0)
    expect(after).toBe(g)
    g = nextTurn(g)
    expect(derive(g).winnerId).toBe('a')
  })

  it('undoing a point gain can remove a not-yet win', () => {
    let g = game('a', 'b')
    g = closeAll(g, 'a', [0])
    g = taps(g, 'a', 0, 2)
    expect(derive(g).winnerId).toBeNull()
    g = taps(g, 'a', 0)
    expect(derive(g).winnerId).toBe('a')
  })
})

describe('players', () => {
  it('names can repeat because ids are keys', () => {
    let g = newGame([{ id: '1', name: 'Ola', color: '' }])
    g = addPlayer(g, { id: '2', name: 'Ola', color: '' })
    g = taps(g, '1', 0, 4)
    const s = derive(g)
    expect(s.byId['1'].points).toBe(0)
    expect(s.byId['2'].points).toBe(20)
  })

  it('removing a player drops their actions', () => {
    let g = game('a', 'b', 'c')
    g = taps(g, 'b', 0, 4)
    g = removePlayer(g, 'b')
    const s = derive(g)
    expect(s.byId.a.points).toBe(0)
    expect(s.byId.b).toBeUndefined()
    expect(g.actions).toHaveLength(0)
  })

  it('reorders', () => {
    const g = movePlayer(game('a', 'b', 'c'), 2, 0)
    expect(g.players.map((x) => x.id)).toEqual(['c', 'a', 'b'])
    expect(derive(g).currentId).toBe('c')
  })
})

describe('new games', () => {
  it('ranking puts the winner first, then by points', () => {
    let g = game('a', 'b', 'c')
    g = taps(g, 'a', 0, 4) // b, c: 20
    g = taps(g, 'b', 0, 3)
    g = taps(g, 'a', 1, 4) // b, c: 39
    g = taps(g, 'b', 1, 3)
    g = taps(g, 'b', 2, 4) // a 18, c 57
    g = closeAll(g, 'a', [0, 1])
    const s = derive(g)
    expect(s.winnerId).toBe('a')
    expect(ranking(g).map((x) => x.id)).toEqual(['a', 'b', 'c'])
  })

  it('rematch reverses the ranking so last place starts', () => {
    let g = game('a', 'b', 'c')
    g = taps(g, 'c', 0, 4) // a, b: 20
    g = taps(g, 'b', 0, 3)
    g = taps(g, 'b', 1, 4) // a, c: 19 -> a 39, c 19
    g = closeAll(g, 'c', [0])
    const r = rematch(g)
    expect(derive(g).winnerId).toBe('c')
    expect(ranking(g).map((x) => x.id)).toEqual(['c', 'b', 'a'])
    expect(r.players.map((x) => x.id)).toEqual(['a', 'b', 'c'])
    expect(r.actions).toHaveLength(0)
  })

  it('restart keeps the order and clears scores', () => {
    let g = game('a', 'b')
    g = taps(g, 'a', 0, 4)
    const r = restart(g)
    expect(r.players.map((x) => x.id)).toEqual(['a', 'b'])
    expect(r.actions).toHaveLength(0)
  })
})
