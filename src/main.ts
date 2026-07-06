import { createApp } from 'vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import App from './App.vue'
import router from './router'
import vDebounce from './directives/debounce'
import vLazy from './directives/lazy'

async function bootstrap() {
  const app = createApp(App)

  const pinia = createPinia()
  pinia.use(piniaPluginPersistedstate)
  app.use(pinia)
  app.use(router)

  // Register custom directives
  app.directive('debounce', vDebounce)
  app.directive('lazy', vLazy)

  // Start MSW in development
  if (import.meta.env.DEV) {
    const { worker } = await import('../mocks/browser')
    await worker.start({
      onUnhandledRequest: 'bypass',
    })
  }

  app.mount('#app')
}

bootstrap()
