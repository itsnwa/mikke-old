<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useGame } from '../game/store'
import { haptic } from '../lib/native'
import Sheet from './Sheet.vue'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()
const g = useGame()

const MAX_PLAYERS = 8
const newName = ref('')
const addInput = ref<HTMLInputElement>()
const editing = ref<string | null>(null)
const editName = ref('')
const confirming = ref<'restart' | 'clear' | null>(null)

// Build stamp + screen measurements, shown when the footer is tapped.
const build = __BUILD_TIME__
const info = ref('')
function toggleInfo() {
  if (info.value) return (info.value = '')
  const probe = document.createElement('div')
  probe.style.cssText =
    'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)'
  document.body.appendChild(probe)
  const cs = getComputedStyle(probe)
  const app = document.getElementById('app')!.getBoundingClientRect()
  info.value = [
    `inner ${innerWidth}×${innerHeight}  screen ${screen.width}×${screen.height}`,
    `visual ${Math.round(visualViewport?.height ?? 0)}  client ${document.documentElement.clientHeight}`,
    `safe top ${cs.paddingTop}  bottom ${cs.paddingBottom}`,
    `--app-h ${getComputedStyle(document.documentElement).getPropertyValue('--app-h')}  #app ${Math.round(app.height)}`,
    `standalone ${matchMedia('(display-mode: standalone)').matches}/${(navigator as { standalone?: boolean }).standalone}`,
    `sw ${navigator.serviceWorker?.controller ? 'yes' : 'no'}  dpr ${devicePixelRatio}`,
  ].join('\n')
  probe.remove()
}

watch(
  () => props.open,
  (open) => {
    if (!open) {
      editing.value = null
      confirming.value = null
    }
  },
)

function add() {
  const name = newName.value.trim()
  if (!name || g.players.value.length >= MAX_PLAYERS) return
  g.addPlayer(name)
  newName.value = ''
  haptic()
  nextTick(() => addInput.value?.focus())
}

function startEdit(id: string, name: string) {
  if (drag.value) return
  editing.value = id
  editName.value = name
  nextTick(() => (document.querySelector('.edit-input') as HTMLInputElement | null)?.select())
}
function saveEdit() {
  if (editing.value && editName.value.trim()) g.renamePlayer(editing.value, editName.value)
  editing.value = null
}
function remove(id: string) {
  g.removePlayer(id)
  editing.value = null
  haptic()
}

function confirm(kind: 'restart' | 'clear') {
  if (kind === 'restart' && !g.started.value) {
    g.restart()
    emit('close')
    return
  }
  if (confirming.value !== kind) {
    confirming.value = kind
    return
  }
  confirming.value = null
  if (kind === 'restart') g.restart()
  else g.clearPlayers()
  haptic()
  emit('close')
}

const tagFor = computed(() => (id: string) => {
  if (!g.started.value) return id === g.players.value[0]?.id ? 'Starts' : ''
  return id === g.state.value.currentId ? 'Throwing' : ''
})

// --- drag to reorder -------------------------------------------------------
const ITEM_H = 56
const drag = ref<{ from: number; dy: number } | null>(null)
let startY = 0

const dragTarget = computed(() => {
  if (!drag.value) return -1
  const n = g.players.value.length
  return Math.max(0, Math.min(n - 1, drag.value.from + Math.round(drag.value.dy / ITEM_H)))
})

function offsetFor(i: number) {
  const d = drag.value
  if (!d) return 0
  if (i === d.from) return d.dy
  const t = dragTarget.value
  if (d.from < t && i > d.from && i <= t) return -ITEM_H
  if (d.from > t && i < d.from && i >= t) return ITEM_H
  return 0
}

function dragStart(e: PointerEvent, i: number) {
  editing.value = null
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  startY = e.clientY
  drag.value = { from: i, dy: 0 }
  haptic()
}
let lastTarget = -1
function dragMove(e: PointerEvent) {
  if (!drag.value) return
  drag.value = { ...drag.value, dy: e.clientY - startY }
  if (dragTarget.value !== lastTarget) {
    if (lastTarget !== -1) haptic(5)
    lastTarget = dragTarget.value
  }
}
function dragEnd() {
  if (!drag.value) return
  const { from } = drag.value
  const to = dragTarget.value
  drag.value = null
  lastTarget = -1
  if (from !== to) g.movePlayer(from, to)
}
</script>

<template>
  <Sheet
    :open="open"
    title="Players"
    :subtitle="g.players.value.length > 1 ? 'Drag ☰ to change the order · tap a name to edit' : 'Add everyone who is playing'"
    @close="emit('close')"
  >
    <div class="list">
      <div
        v-for="(p, i) in g.players.value"
        :key="p.id"
        class="item"
        :class="{ dragging: drag?.from === i, shifting: !!drag && drag.from !== i }"
        :style="{ '--c': p.color, transform: offsetFor(i) ? `translateY(${offsetFor(i)}px)` : undefined }"
      >
        <div class="sw">{{ p.name.slice(0, 1).toUpperCase() }}</div>
        <template v-if="editing === p.id">
          <input
            v-model="editName"
            class="edit-input"
            maxlength="20"
            enterkeyhint="done"
            autocomplete="off"
            @keydown.enter="saveEdit"
            @blur="saveEdit"
          />
          <button class="remove" @pointerdown.prevent @click="remove(p.id)">Remove</button>
        </template>
        <template v-else>
          <button class="nm" @click="startEdit(p.id, p.name)">{{ p.name }}</button>
          <span v-if="tagFor(p.id)" class="tag">{{ tagFor(p.id) }}</span>
          <span
            v-if="g.players.value.length > 1"
            class="grip"
            aria-label="Drag to reorder"
            @pointerdown="dragStart($event, i)"
            @pointermove="dragMove"
            @pointerup="dragEnd"
            @pointercancel="dragEnd"
          >
            <svg viewBox="0 0 20 20" fill="currentColor"><rect x="3" y="5" width="14" height="2" rx="1" /><rect x="3" y="9" width="14" height="2" rx="1" /><rect x="3" y="13" width="14" height="2" rx="1" /></svg>
          </span>
        </template>
      </div>

      <form v-if="g.players.value.length < MAX_PLAYERS" class="item add" @submit.prevent="add">
        <span class="plus">+</span>
        <input
          ref="addInput"
          v-model="newName"
          placeholder="Add player"
          maxlength="20"
          enterkeyhint="done"
          autocomplete="off"
          autocapitalize="words"
        />
        <button v-if="newName.trim()" class="add-btn" type="submit">Add</button>
      </form>
    </div>

    <div v-if="g.players.value.length" class="actions">
      <button class="btn block" :class="{ armed: confirming === 'restart' }" @click="confirm('restart')">
        {{ confirming === 'restart' ? 'Tap to confirm' : 'Restart game' }}
      </button>
      <button class="btn block danger" :class="{ armed: confirming === 'clear' }" @click="confirm('clear')">
        {{ confirming === 'clear' ? 'Tap to confirm' : 'Clear players' }}
      </button>
    </div>
    <button v-if="g.players.value.length" class="btn block primary done" @click="emit('close')">
      {{ g.started.value ? 'Done' : 'Start game' }}
    </button>
    <button class="build" @click="toggleInfo">Mikke · {{ build }}</button>
    <pre v-if="info" class="info">{{ info }}</pre>
  </Sheet>
</template>

<style scoped>
.list {
  background: var(--surface2);
  border-radius: 14px;
  margin: 4px 0 14px;
}
.item {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 56px;
  padding: 0 6px 0 14px;
  border-bottom: 1px solid var(--surface3);
  position: relative;
  background: var(--surface2);
}
.item:first-child {
  border-radius: 14px 14px 0 0;
}
.item:last-child {
  border-bottom: 0;
  border-radius: 0 0 14px 14px;
}
.item:only-child {
  border-radius: 14px;
}
.item.shifting {
  transition: transform 0.2s var(--ease-out);
}
.item.dragging {
  z-index: 2;
  background: var(--surface3);
  border-radius: 12px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.5);
  scale: 1.03;
}
.sw {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--c);
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 13px;
  color: #000;
}
.nm {
  flex: 1;
  text-align: left;
  font-weight: 600;
  font-size: 16px;
  height: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tag {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--green);
}
.grip {
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #5a5a60;
  touch-action: none;
  cursor: grab;
}
.grip svg {
  width: 20px;
  height: 20px;
}
input {
  flex: 1;
  min-width: 0;
  height: 40px;
  background: transparent;
  border: 0;
  outline: 0;
  font-size: 16px; /* 16px keeps iOS from zooming on focus */
  font-weight: 600;
}
input::placeholder {
  color: var(--green);
  font-weight: 600;
}
.edit-input {
  background: var(--surface3);
  border-radius: 8px;
  padding: 0 10px;
}
.remove {
  color: var(--red);
  font-weight: 600;
  font-size: 15px;
  padding: 0 10px;
  height: 44px;
}
.add .plus {
  width: 28px;
  text-align: center;
  font-size: 24px;
  font-weight: 400;
  color: var(--green);
}
.add-btn {
  color: var(--green);
  font-weight: 700;
  padding: 0 12px;
  height: 44px;
}
.actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.armed {
  background: var(--red) !important;
  color: #fff !important;
}
.done {
  margin-top: 8px;
}
.build {
  display: block;
  width: 100%;
  margin-top: 10px;
  padding: 6px;
  font-size: 11px;
  color: var(--faint);
}
.info {
  font: 11px/1.5 ui-monospace, Menlo, monospace;
  color: var(--dim);
  white-space: pre-wrap;
  user-select: text;
  -webkit-user-select: text;
}
</style>
