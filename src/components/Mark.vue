<script setup lang="ts">
defineProps<{ count: number }>()
</script>

<template>
  <svg v-if="count > 0" class="mark" viewBox="0 0 26 26" aria-hidden="true">
    <line class="s1" x1="7" y1="19" x2="19" y2="7" />
    <line v-if="count > 1" class="s2" x1="7" y1="7" x2="19" y2="19" />
    <circle v-if="count > 2" class="s3" cx="13" cy="13" r="11" />
  </svg>
</template>

<style scoped>
.mark {
  width: 28px;
  height: 28px;
  color: var(--c);
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  overflow: visible;
}
line {
  stroke-width: 2.6;
  stroke-dasharray: 17;
  animation: draw 0.22s var(--ease-out) both;
}
circle {
  stroke-width: 2.4;
  stroke-dasharray: 70;
  animation: draw-c 0.3s var(--ease-out) both;
  transform-origin: center;
  transform: rotate(-90deg);
}
@keyframes draw {
  from {
    stroke-dashoffset: 17;
  }
}
@keyframes draw-c {
  from {
    stroke-dashoffset: 70;
  }
}
</style>
