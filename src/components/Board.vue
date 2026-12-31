<script setup lang="ts">
import { ref, watch } from 'vue'
import { ROWS, MAX_MARKS } from '../game/rules'
import { useGame } from '../game/store'
import Mark from './Mark.vue'

const emit = defineEmits<{ tap: [playerId: string, row: number] }>()
const g = useGame()

// Players who just got points: flash their header and show "+n".
const flash = ref<{ ids: Set<string>; points: number; key: number } | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined
watch(
  () => g.state.value.lastScore,
  (s, prev) => {
    // only for a newly added action, not when undoing back to an older one
    if (!s || s.actionIndex !== g.game.value.actions.length - 1) return
    if (prev && prev.actionIndex === s.actionIndex) return
    clearTimeout(timer)
    flash.value = { ids: new Set(s.playerIds), points: s.points, key: s.actionIndex }
    timer = setTimeout(() => (flash.value = null), 1100)
  },
)

const allClosedRow = (row: number) => g.players.value.every((p) => g.state.value.byId[p.id].marks[row] >= MAX_MARKS)
</script>

<template>
  <div class="board" :style="{ '--n': g.players.value.length }">
    <div class="col labels">
      <div class="head" />
      <div v-for="(r, i) in ROWS" :key="r" class="cell" :class="{ special: i > 6, done: allClosedRow(i) }">
        {{ r }}
      </div>
    </div>

    <TransitionGroup name="col">
      <div
        v-for="p in g.players.value"
        :key="p.id"
        class="col"
        :class="{ current: p.id === g.state.value.currentId, hit: flash?.ids.has(p.id) }"
        :style="{ '--c': p.color }"
      >
        <button class="head" :aria-label="`${p.name}, ${g.state.value.byId[p.id].points} points`" @click="g.setTurn(p.id)">
          <span class="name"><span class="dot" />{{ p.name }}</span>
          <span class="pts" :class="{ zero: !g.state.value.byId[p.id].points }">
            {{ g.state.value.byId[p.id].points }}
          </span>
          <span v-if="flash?.ids.has(p.id)" :key="flash.key" class="plus">+{{ flash.points }}</span>
        </button>
        <button
          v-for="(r, row) in ROWS"
          :key="r"
          class="cell"
          :class="{ done: allClosedRow(row) }"
          :disabled="p.id !== g.state.value.currentId"
          :aria-label="`${p.name} ${r}: ${g.state.value.byId[p.id].marks[row]} marks`"
          @click="emit('tap', p.id, row)"
        >
          <Mark :count="g.state.value.byId[p.id].marks[row]" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.board {
  display: grid;
  grid-template-columns: 46px repeat(var(--n), minmax(0, 1fr));
  height: 100%;
}
.col {
  display: flex;
  flex-direction: column;
  position: relative;
  min-width: 0;
  transition: background-color 0.3s;
}
.col + .col {
  border-left: 1px solid var(--line);
}
.head {
  flex: 0 0 68px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  border-bottom: 1px solid var(--line);
  position: relative;
  transition: background-color 0.6s;
}
.name {
  font-weight: 650;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  padding: 0 6px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--dim);
}
.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--c);
  flex: none;
}
.pts {
  font-size: 22px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
  transition: color 0.6s;
}
.pts.zero {
  color: var(--faint);
}
.plus {
  position: absolute;
  bottom: 4px;
  font-size: 11px;
  font-weight: 700;
  color: var(--red);
  animation: plus 1.1s var(--ease-out) both;
}
@keyframes plus {
  0% {
    opacity: 0;
    transform: translateY(6px);
  }
  15%,
  70% {
    opacity: 1;
    transform: none;
  }
  100% {
    opacity: 0;
    transform: translateY(-4px);
  }
}
.cell {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid var(--line);
  transition: background-color 0.15s;
}
.cell:last-child {
  border-bottom: 0;
}
.cell:disabled {
  cursor: default;
}
.cell.done {
  background: rgba(255, 255, 255, 0.025);
}
.labels .cell {
  font-weight: 700;
  font-size: 16px;
  color: #d4d4d8;
}
.labels .cell.special {
  color: var(--dim);
  font-size: 14px;
}
.labels .cell.done {
  color: var(--faint);
  text-decoration: line-through;
}

.col.current {
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--c) 17%, transparent),
    color-mix(in srgb, var(--c) 7%, transparent)
  );
}
.col.current::after {
  content: '';
  position: absolute;
  top: 0;
  left: 10px;
  right: 10px;
  height: 3px;
  border-radius: 0 0 3px 3px;
  background: var(--c);
}
.col.current .name {
  color: var(--text);
}
.col.current .cell:active {
  background: color-mix(in srgb, var(--c) 28%, transparent);
  transition: none;
}
.col.hit .head {
  background: color-mix(in srgb, var(--red) 28%, transparent);
  transition: none;
}
.col.hit .pts {
  color: var(--red);
  transition: none;
}

.col-move {
  transition: transform 0.35s var(--ease-out);
}
</style>
