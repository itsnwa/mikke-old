import { createApp } from 'vue'
import { registerSW } from 'virtual:pwa-register'
import App from './App.vue'
import './style.css'

// Lets :active press states show instantly on iOS.
document.addEventListener('touchstart', () => {}, { passive: true })
// Block pinch zoom (iOS ignores user-scalable=no).
document.addEventListener('gesturestart', (e) => e.preventDefault())

createApp(App).mount('#app')

if (import.meta.env.PROD) registerSW({ immediate: true })
