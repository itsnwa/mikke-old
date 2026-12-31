/**
 * Mickey Mouse darts rules. Pure functions, no Vue.
 *
 * A game is the list of players plus the list of actions taken. Everything
 * else (marks, points, whose turn it is, the winner) is derived by replaying
 * the actions, so undo is simply "drop the last action".
 */

export const ROWS = ['20', '19', '18', '17', '16', '15', '14', 'T', 'D', 'B'] as const
export type Row = number // index into ROWS, 0..9

export const ROW_TRIPLE = 7
export const ROW_DOUBLE = 8
export const ROW_BULL = 9
export const MAX_MARKS = 3
export const BULL = 25

export interface Player {
  id: string
  name: string
  color: string
}

export type Action =
  /** A tap on a row. `pick` is the number hit for T/D on a closed row (1-20, or 25 = bull on D). */
  | { type: 'hit'; playerId: string; row: Row; pick?: number }
  /** The turn moves to this player. */
  | { type: 'turn'; playerId: string }

export interface Game {
  players: Player[]
  actions: Action[]
}

export interface PlayerState {
  marks: number[]
  points: number
  /** Index of the action that closed this player's last row, or null if not all closed. */
  closedAt: number | null
}

export interface LastScore {
  actionIndex: number
  points: number
  playerIds: string[]
}

export interface GameState {
  byId: Record<string, PlayerState>
  currentId: string | null
  winnerId: string | null
  /** The most recent action that gave points to someone. */
  lastScore: LastScore | null
}

export function newGame(players: Player[] = []): Game {
  return { players, actions: [] }
}

export function needsPick(row: Row): boolean {
  return row === ROW_TRIPLE || row === ROW_DOUBLE
}

/** The numbers that can be picked for a T or D row, highest first. */
export function pickOptions(row: Row): number[] {
  const nums = Array.from({ length: 20 }, (_, i) => 20 - i)
  return row === ROW_DOUBLE ? [...nums, BULL] : nums
}

/** Points given to the other players when `row` is hit while closed. */
export function pointsFor(row: Row, pick?: number): number {
  if (row < ROW_TRIPLE) return Number(ROWS[row])
  if (row === ROW_BULL) return BULL
  if (pick === undefined || !Number.isInteger(pick)) throw new Error('T/D needs a pick')
  if (row === ROW_TRIPLE) {
    if (pick < 1 || pick > 20) throw new Error(`Invalid triple ${pick}`)
    return pick * 3
  }
  if (pick === BULL) return 50
  if (pick < 1 || pick > 20) throw new Error(`Invalid double ${pick}`)
  return pick * 2
}

function emptyState(): PlayerState {
  return { marks: ROWS.map(() => 0), points: 0, closedAt: null }
}

const allClosed = (p: PlayerState) => p.marks.every((m) => m >= MAX_MARKS)

export function derive(game: Game): GameState {
  const byId: Record<string, PlayerState> = {}
  for (const p of game.players) byId[p.id] = emptyState()
  let currentId = game.players[0]?.id ?? null
  let winnerId: string | null = null
  let lastScore: LastScore | null = null

  game.actions.forEach((action, i) => {
    const actor = byId[action.playerId]
    if (!actor) return // player was removed
    if (action.type === 'turn') {
      currentId = action.playerId
      return
    }
    if (winnerId) return

    if (actor.marks[action.row] < MAX_MARKS) {
      actor.marks[action.row]++
      if (allClosed(actor)) actor.closedAt = i
    } else {
      const victims = game.players.filter((p) => byId[p.id].marks[action.row] < MAX_MARKS)
      if (victims.length) {
        const pts = pointsFor(action.row, action.pick)
        for (const v of victims) byId[v.id].points += pts
        lastScore = { actionIndex: i, points: pts, playerIds: victims.map((v) => v.id) }
      }
    }
    winnerId = findWinner(game.players, byId)
  })

  return { byId, currentId, winnerId, lastScore }
}

/**
 * A player wins when all their rows are closed and nobody has fewer points.
 * If several qualify at once, the one who closed everything first wins.
 */
function findWinner(players: Player[], byId: Record<string, PlayerState>): string | null {
  if (!players.length) return null
  const low = Math.min(...players.map((p) => byId[p.id].points))
  const candidates = players
    .filter((p) => allClosed(byId[p.id]) && byId[p.id].points === low)
    .sort((a, b) => byId[a.id].closedAt! - byId[b.id].closedAt!)
  return candidates[0]?.id ?? null
}

/** Whether tapping `row` for this player does anything right now. */
export function canHit(game: Game, state: GameState, playerId: string, row: Row): boolean {
  if (state.winnerId) return false
  const me = state.byId[playerId]
  if (!me) return false
  if (me.marks[row] < MAX_MARKS) return true
  return game.players.some((p) => state.byId[p.id].marks[row] < MAX_MARKS)
}

/** Records a tap. Returns the same game if the tap does nothing. */
export function hit(game: Game, playerId: string, row: Row, pick?: number): Game {
  const state = derive(game)
  if (!canHit(game, state, playerId, row)) return game
  const closed = state.byId[playerId].marks[row] >= MAX_MARKS
  if (closed && needsPick(row)) {
    pointsFor(row, pick) // validates
    return { ...game, actions: [...game.actions, { type: 'hit', playerId, row, pick }] }
  }
  return { ...game, actions: [...game.actions, { type: 'hit', playerId, row }] }
}

/** Whether this tap needs a T/D number before it can be recorded. */
export function hitNeedsPick(game: Game, playerId: string, row: Row): boolean {
  const state = derive(game)
  return needsPick(row) && canHit(game, state, playerId, row) && state.byId[playerId].marks[row] >= MAX_MARKS
}

export function setTurn(game: Game, playerId: string): Game {
  const state = derive(game)
  if (state.currentId === playerId || !state.byId[playerId]) return game
  return { ...game, actions: [...game.actions, { type: 'turn', playerId }] }
}

export function nextTurn(game: Game): Game {
  const { currentId } = derive(game)
  const n = game.players.length
  if (n < 2) return game
  const i = game.players.findIndex((p) => p.id === currentId)
  return setTurn(game, game.players[(i + 1) % n].id)
}

export function undo(game: Game): Game {
  if (!game.actions.length) return game
  return { ...game, actions: game.actions.slice(0, -1) }
}

/** Best first: winner, then fewest points, then most marks. */
export function ranking(game: Game, state = derive(game)): Player[] {
  const marks = (id: string) => state.byId[id].marks.reduce((a, b) => a + b, 0)
  return [...game.players].sort((a, b) => {
    if (a.id === state.winnerId) return -1
    if (b.id === state.winnerId) return 1
    return state.byId[a.id].points - state.byId[b.id].points || marks(b.id) - marks(a.id)
  })
}

/** New game with the same players, last place starting. */
export function rematch(game: Game): Game {
  return newGame(ranking(game).reverse())
}

/** Same players in the same order, scores cleared. */
export function restart(game: Game): Game {
  return newGame(game.players)
}

export function addPlayer(game: Game, player: Player): Game {
  return { ...game, players: [...game.players, player] }
}

export function removePlayer(game: Game, playerId: string): Game {
  return {
    players: game.players.filter((p) => p.id !== playerId),
    actions: game.actions.filter((a) => a.playerId !== playerId),
  }
}

export function renamePlayer(game: Game, playerId: string, name: string): Game {
  return { ...game, players: game.players.map((p) => (p.id === playerId ? { ...p, name } : p)) }
}

export function movePlayer(game: Game, from: number, to: number): Game {
  const players = [...game.players]
  const [p] = players.splice(from, 1)
  players.splice(to, 0, p)
  return { ...game, players }
}
