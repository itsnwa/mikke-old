import { computed, shallowRef, watch } from 'vue'
import * as R from './rules'
import type { Game, Player } from './rules'

const KEY = 'mikke:game:v1'

export const COLORS = ['#30d67b', '#5aa9ff', '#ffb340', '#ff6fae', '#b18cff', '#3fe0d0', '#ff7a45', '#e5e5ea']

function load(): Game {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const g = JSON.parse(raw) as Game
      if (Array.isArray(g.players) && Array.isArray(g.actions)) {
        R.derive(g) // throws on corrupt data
        return g
      }
    }
  } catch {
    /* start fresh */
  }
  return R.newGame()
}

const game = shallowRef<Game>(load())
watch(game, (g) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(g))
  } catch {
    /* storage full or blocked */
  }
})

const state = computed(() => R.derive(game.value))

function uid() {
  return globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)
}

function nextColor(players: Player[]) {
  const used = new Set(players.map((p) => p.color))
  return COLORS.find((c) => !used.has(c)) ?? COLORS[players.length % COLORS.length]
}

export function useGame() {
  return {
    game,
    state,
    players: computed(() => game.value.players),
    current: computed(() => game.value.players.find((p) => p.id === state.value.currentId) ?? null),
    winner: computed(() => game.value.players.find((p) => p.id === state.value.winnerId) ?? null),
    canUndo: computed(() => game.value.actions.length > 0),
    started: computed(() => game.value.actions.some((a) => a.type === 'hit')),

    hit: (playerId: string, row: number, pick?: number) => (game.value = R.hit(game.value, playerId, row, pick)),
    needsPick: (playerId: string, row: number) => R.hitNeedsPick(game.value, playerId, row),
    canHit: (playerId: string, row: number) => R.canHit(game.value, state.value, playerId, row),
    setTurn: (playerId: string) => (game.value = R.setTurn(game.value, playerId)),
    nextTurn: () => (game.value = R.nextTurn(game.value)),
    undo: () => (game.value = R.undo(game.value)),
    restart: () => (game.value = R.restart(game.value)),
    rematch: () => (game.value = R.rematch(game.value)),
    clearPlayers: () => (game.value = R.newGame()),
    ranking: () => R.ranking(game.value, state.value),

    addPlayer(name: string) {
      const p = { id: uid(), name: name.trim(), color: nextColor(game.value.players) }
      game.value = R.addPlayer(game.value, p)
      return p
    },
    removePlayer: (id: string) => (game.value = R.removePlayer(game.value, id)),
    renamePlayer: (id: string, name: string) => (game.value = R.renamePlayer(game.value, id, name.trim())),
    movePlayer: (from: number, to: number) => (game.value = R.movePlayer(game.value, from, to)),
  }
}
