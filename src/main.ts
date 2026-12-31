import { createApp } from 'vue'
import { registerSW } from 'virtual:pwa-register'
import App from './App.vue'
import './style.css'

// Lets :active press states show instantly on iOS.
document.addEventListener('touchstart', () => {}, { passive: true })
// Block pinch zoom (iOS ignores user-scalable=no).
document.addEventListener('gesturestart', (e) => e.preventDefault())

// iOS home-screen apps with a translucent status bar can report a window
// shorter than the screen by the status bar height, leaving a gap at the
// bottom. Size the app from the screen in that case.
function setAppHeight() {
  const standalone =
    matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
  let h = window.innerHeight
  if (standalone) {
    const portrait = matchMedia('(orientation: portrait)').matches
    const screenH = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height)
    if (screenH > h && screenH - h < 80) h = screenH
  }
  document.documentElement.style.setProperty('--app-h', `${h}px`)
}
setAppHeight()
addEventListener('resize', setAppHeight)
addEventListener('orientationchange', () => setTimeout(setAppHeight, 300))

createApp(App).mount('#app')

if (import.meta.env.PROD) registerSW({ immediate: true })
