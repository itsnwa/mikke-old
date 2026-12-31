<script setup lang="ts">
import { computed } from 'vue'
import { useGame } from '../game/store'
import winningGif from '../assets/winning.gif'

const emit = defineEmits<{ players: [] }>()
const g = useGame()

const ranked = computed(() => g.ranking())
const nextOrder = computed(() => [...ranked.value].reverse().map((p) => p.name))
const winner = computed(() => g.winner.value!)
</script>

<template>
  <div class="win" :style="{ '--c': winner.color }">
    <div class="top">
      <img :src="winningGif" alt="" class="gif" />
      <h1>{{ winner.name }} wins</h1>
      <p class="sub">All closed with the lowest score</p>
    </div>
    <ol class="ranks">
      <li v-for="(p, i) in ranked" :key="p.id" :class="{ first: i === 0 }" :style="{ '--pc': p.color }">
        <span class="pos">{{ i + 1 }}</span>
        <span class="dot" />
        <span class="nm">{{ p.name }}</span>
        <span class="p">{{ g.state.value.byId[p.id].points }}</span>
      </li>
    </ol>
    <div class="bottom">
      <p v-if="ranked.length > 1" class="note">
        Next game: {{ nextOrder[0] }} starts<template v-if="nextOrder.length > 1">, then {{ nextOrder.slice(1).join(', ') }}</template>
      </p>
      <button class="btn block primary" @click="g.rematch()">Play again</button>
      <div class="row">
        <button class="btn block" @click="g.undo()">Undo last throw</button>
        <button class="btn block" @click="emit('players')">Edit players</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.win {
  position: absolute;
  inset: 0;
  z-index: 30;
  display: flex;
  flex-direction: column;
  padding: calc(var(--safe-top) + 28px) 20px calc(var(--safe-bottom) + 16px);
  background: radial-gradient(120% 55% at 50% 0%, color-mix(in srgb, var(--c) 32%, transparent), transparent 70%), #000;
  overflow-y: auto;
  max-width: 560px;
  margin: 0 auto;
}
.top {
  text-align: center;
}
.gif {
  width: 100%;
  max-height: 26vh;
  object-fit: cover;
  border-radius: 18px;
  margin-bottom: 18px;
}
h1 {
  font-size: 30px;
  letter-spacing: -0.02em;
}
.sub {
  color: var(--dim);
  margin: 2px 0 22px;
}
.ranks {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
li {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 54px;
  padding: 0 16px;
  border-radius: 14px;
  background: var(--surface);
  font-weight: 650;
}
li.first {
  background: color-mix(in srgb, var(--c) 24%, var(--surface));
}
.pos {
  width: 20px;
  color: var(--dim);
}
.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--pc);
}
.nm {
  flex: 1;
}
.p {
  font-variant-numeric: tabular-nums;
}
.bottom {
  margin-top: auto;
  padding-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.note {
  font-size: 13px;
  color: var(--dim);
  text-align: center;
  margin-bottom: 4px;
}
.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
</style>
