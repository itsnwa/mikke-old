<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useGame } from './game/store'
import { haptic, useWakeLock } from './lib/native'
import Board from './components/Board.vue'
import PickerSheet from './components/PickerSheet.vue'
import PlayersSheet from './components/PlayersSheet.vue'
import WinScreen from './components/WinScreen.vue'

const g = useGame()

const playersOpen = ref(false)
const picker = ref<{ open: boolean; playerId: string; row: number }>({ open: false, playerId: '', row: 7 })

onMounted(() => {
  if (!g.players.value.length) playersOpen.value = true
})

watch(g.winner, (w) => {
  if (w) picker.value.open = false
})

useWakeLock(computed(() => g.players.value.length > 0 && !g.winner.value))

function tap(playerId: string, row: number) {
  if (!g.canHit(playerId, row)) return
  if (g.needsPick(playerId, row)) {
    picker.value = { open: true, playerId, row }
    haptic()
    return
  }
  g.hit(playerId, row)
  haptic()
}

function pick(n: number) {
  g.hit(picker.value.playerId, picker.value.row, n)
  picker.value.open = false
  haptic()
}

function undo() {
  g.undo()
  haptic()
}
function next() {
  g.nextTurn()
  haptic()
}
</script>

<template>
  <main class="app">
    <section v-if="g.players.value.length" class="board-wrap">
      <Board @tap="tap" />
    </section>
    <section v-else class="empty">
      <svg viewBox="0 0 26 26" class="logo" aria-hidden="true">
        <line x1="7" y1="19" x2="19" y2="7" /><line x1="7" y1="7" x2="19" y2="19" /><circle cx="13" cy="13" r="11" />
      </svg>
      <h1>Mikke</h1>
      <p>Mickey Mouse darts scoreboard</p>
      <button class="btn primary" @click="playersOpen = true">Add players</button>
    </section>

    <nav class="toolbar">
      <button class="btn icon" aria-label="Undo" :disabled="!g.canUndo.value" @click="undo">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg>
      </button>
      <div class="turn" aria-live="polite">
        <template v-if="g.current.value">
          <span>Throwing</span>
          <b :style="{ color: g.current.value.color }">{{ g.current.value.name }}</b>
        </template>
      </div>
      <button v-if="g.players.value.length > 1" class="btn" @click="next">
        Next
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m9 6 6 6-6 6" /></svg>
      </button>
      <button class="btn icon" aria-label="Players and game" @click="playersOpen = true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.6.8 2.7 2.5 3 5.2" /></svg>
      </button>
    </nav>

    <Transition name="win">
      <WinScreen v-if="g.winner.value" @players="playersOpen = true" />
    </Transition>

    <PickerSheet :open="picker.open" :row="picker.row" @pick="pick" @close="picker.open = false" />
    <PlayersSheet :open="playersOpen" @close="playersOpen = false" />
  </main>
</template>

<style scoped>
.app {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: var(--app-h, 100%);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding-top: var(--safe-top);
}
.board-wrap {
  flex: 1;
  min-height: 0;
  padding-left: env(safe-area-inset-left);
  padding-right: env(safe-area-inset-right);
}
.empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  text-align: center;
}
.empty .logo {
  width: 72px;
  height: 72px;
  fill: none;
  stroke: var(--green);
  stroke-width: 2.2;
  stroke-linecap: round;
  margin-bottom: 10px;
}
.empty h1 {
  font-size: 28px;
  letter-spacing: -0.02em;
}
.empty p {
  color: var(--dim);
  margin-bottom: 20px;
}
.toolbar {
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px calc(var(--safe-bottom) + 10px);
  border-top: 1px solid var(--line);
  background: rgba(12, 12, 14, 0.92);
}
.turn {
  flex: 1;
  min-width: 0;
  text-align: center;
  font-size: 12px;
  color: var(--dim);
  line-height: 1.2;
}
.turn b {
  display: block;
  font-size: 15px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.win-enter-active {
  transition: opacity 0.4s, transform 0.5s var(--ease-out);
}
.win-leave-active {
  transition: opacity 0.2s;
}
.win-enter-from {
  opacity: 0;
  transform: scale(0.96);
}
.win-leave-to {
  opacity: 0;
}
</style>
