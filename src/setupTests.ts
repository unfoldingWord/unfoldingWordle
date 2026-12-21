// jest-dom adds custom matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { clearDefinitionCache } from './lib/definitions'

// Testing Library only unmounts rendered components by itself when the test
// runner has global afterEach; Vitest doesn't by default.
afterEach(() => {
  cleanup()
  // each test sets up its own fetch, so don't reuse an earlier test's answers
  clearDefinitionCache()
})
