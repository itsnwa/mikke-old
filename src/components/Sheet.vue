<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ open: boolean; title?: string; subtitle?: string }>()
const emit = defineEmits<{ close: [] }>()

const dy = ref(0)
const dragging = ref(false)
let startY = 0
let lastY = 0
let lastT = 0
let velocity = 0

function down(e: PointerEvent) {
  dragging.value = true
  startY = lastY = e.clientY
  lastT = e.timeStamp
  velocity = 0
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function move(e: PointerEvent) {
  if (!dragging.value) return
  const d = e.clientY - startY
  // rubber band upwards
  dy.value = d > 0 ? d : -Math.sqrt(-d) * 2
  const dt = e.timeStamp - lastT
  if (dt > 0) velocity = (e.clientY - lastY) / dt
  lastY = e.clientY
  lastT = e.timeStamp
}
function up() {
  if (!dragging.value) return
  dragging.value = false
  if (dy.value > 120 || velocity > 0.6) emit('close')
  dy.value = 0
}
</script>

<template>
  <Transition name="scrim">
    <div v-if="open" class="scrim" @click="emit('close')" />
  </Transition>
  <Transition name="sheet">
    <div
      v-if="open"
      class="sheet"
      role="dialog"
      aria-modal="true"
      :aria-label="title"
      :class="{ dragging }"
      :style="{ transform: dy ? `translateY(${dy}px)` : undefined }"
    >
      <div class="handle" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up">
        <div class="grabber" />
        <h2 v-if="title">{{ title }}</h2>
        <p v-if="subtitle" class="sub">{{ subtitle }}</p>
      </div>
      <div class="body">
        <slot />
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.scrim {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  z-index: 40;
}
.sheet {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 41;
  max-width: 560px;
  margin: 0 auto;
  max-height: calc(100% - var(--safe-top) - 24px);
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border-radius: 26px 26px 0 0;
  padding-bottom: calc(var(--safe-bottom) + 16px);
  transition: transform 0.35s var(--ease-out);
  box-shadow: 0 -10px 40px rgba(0, 0, 0, 0.4);
}
.sheet.dragging {
  transition: none;
}
.handle {
  padding: 8px 20px 14px;
  touch-action: none;
  cursor: grab;
}
.grabber {
  width: 36px;
  height: 5px;
  border-radius: 3px;
  background: var(--faint);
  margin: 0 auto 12px;
}
h2 {
  font-size: 17px;
  font-weight: 700;
  text-align: center;
}
.sub {
  font-size: 13px;
  color: var(--dim);
  text-align: center;
  margin-top: 3px;
}
.body {
  padding: 0 16px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.sheet-enter-active {
  transition: transform 0.42s var(--ease-out);
}
.sheet-leave-active {
  transition: transform 0.25s ease-in;
}
.sheet-enter-from,
.sheet-leave-to {
  transform: translateY(100%) !important;
}
.scrim-enter-active,
.scrim-leave-active {
  transition: opacity 0.3s;
}
.scrim-enter-from,
.scrim-leave-to {
  opacity: 0;
}
</style>
