<script setup lang="ts">
import { computed } from 'vue'
import { BULL, MAX_MARKS, ROW_DOUBLE, pickOptions, pointsFor } from '../game/rules'
import { useGame } from '../game/store'
import Sheet from './Sheet.vue'

const props = defineProps<{ open: boolean; row: number }>()
const emit = defineEmits<{ pick: [n: number]; close: [] }>()
const g = useGame()

const isDouble = computed(() => props.row === ROW_DOUBLE)
const options = computed(() => pickOptions(props.row))

const subtitle = computed(() => {
  const names = g.players.value.filter((p) => g.state.value.byId[p.id].marks[props.row] < MAX_MARKS).map((p) => p.name)
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]
  if (!names.length) return ''
  return `${list} ${names.length > 1 ? 'get' : 'gets'} ${isDouble.value ? '2×' : '3×'} the number`
})
</script>

<template>
  <Sheet :open="open" :title="isDouble ? 'Which double?' : 'Which triple?'" :subtitle="subtitle" @close="emit('close')">
    <div class="nums">
      <button
        v-for="n in options"
        :key="n"
        class="num"
        :class="{ bull: n === BULL }"
        @click="emit('pick', n)"
      >
        <template v-if="n === BULL">Bull <small>50</small></template>
        <template v-else>
          {{ n }}<small>{{ pointsFor(row, n) }}</small>
        </template>
      </button>
    </div>
    <button class="btn block cancel" @click="emit('close')">Cancel</button>
  </Sheet>
</template>

<style scoped>
.nums {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.num {
  height: 56px;
  border-radius: 14px;
  background: var(--surface2);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 19px;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  transition: transform 0.12s var(--ease-out), background 0.12s;
}
.num small {
  font-size: 11px;
  font-weight: 600;
  color: var(--dim);
}
.num:active {
  transform: scale(0.94);
  background: var(--red);
}
.num:active small {
  color: #fff;
}
.num.bull {
  grid-column: span 4;
  flex-direction: row;
  gap: 8px;
  font-size: 17px;
}
.cancel {
  margin-top: 10px;
  background: transparent;
  color: var(--dim);
}
</style>
