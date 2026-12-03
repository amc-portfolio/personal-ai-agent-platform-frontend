// Global vitest setup.
//
// 1. Adds jest-dom matchers (toBeInTheDocument, etc.) to expect().
// 2. Unmounts each test's rendered tree afterwards. Vitest runs with
//    `globals: false` (imports come from 'vitest' explicitly), so
//    @testing-library/react cannot auto-register its cleanup — without
//    this, DOM from previous tests leaks into the same jsdom document
//    and queries match elements from multiple tests at once.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
})
