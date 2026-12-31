import { onBeforeUnmount, onMounted, watch, type Ref } from 'vue'

let switchLabel: HTMLLabelElement | null = null

/**
 * Short tap feedback. Android: vibrate. iOS 18+: toggling a hidden
 * <input switch> produces the system haptic.
 */
export function haptic(ms = 8) {
  if (navigator.vibrate) {
    navigator.vibrate(ms)
    return
  }
  if (!switchLabel) {
    switchLabel = document.createElement('label')
    switchLabel.ariaHidden = 'true'
    switchLabel.style.cssText = 'position:fixed;left:-9999px;opacity:0;pointer-events:none'
    const input = document.createElement('input')
    input.type = 'checkbox'
    input.setAttribute('switch', '')
    switchLabel.appendChild(input)
    document.body.appendChild(switchLabel)
  }
  switchLabel.click()
}

/** Keeps the screen on while `active` is true and the page is visible. */
export function useWakeLock(active: Ref<boolean>) {
  let lock: WakeLockSentinel | null = null

  async function sync() {
    const want = active.value && document.visibilityState === 'visible'
    if (want && !lock && 'wakeLock' in navigator) {
      try {
        lock = await navigator.wakeLock.request('screen')
        lock.addEventListener('release', () => (lock = null))
      } catch {
        /* not allowed right now */
      }
    } else if (!want && lock) {
      await lock.release().catch(() => {})
      lock = null
    }
  }

  onMounted(() => {
    document.addEventListener('visibilitychange', sync)
    sync()
  })
  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', sync)
    lock?.release()
  })
  watch(active, sync)
}
