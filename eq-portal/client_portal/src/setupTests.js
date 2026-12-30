import '@testing-library/jest-dom'

// Stub de IntersectionObserver para jsdom (usado por ScrollApple).
// Permite observar/desobservar sin errores; las pruebas que necesiten
// disparar la intersección pueden reemplazar globalThis.IntersectionObserver.
if (typeof globalThis.IntersectionObserver === 'undefined') {
  globalThis.IntersectionObserver = class IntersectionObserver {
    constructor(callback) {
      this.callback = callback
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}
