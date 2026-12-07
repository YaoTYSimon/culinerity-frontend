import '@testing-library/jest-dom/vitest'
import { webcrypto } from 'node:crypto'
import { loadAllLanguages } from '../../packages/core/src/i18n/load'

// The app loads one language on demand; tests start with all of them so a switch is immediate.
await loadAllLanguages()

// jsdom lacks crypto.subtle (and may lack randomUUID): use Node's Web Crypto.
if (!globalThis.crypto?.subtle || typeof globalThis.crypto.randomUUID !== 'function') {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true, writable: true })
}
