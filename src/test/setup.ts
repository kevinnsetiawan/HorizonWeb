import '@testing-library/jest-dom'
import { vi } from 'vitest'

// JSDOM has no scroll surface when a route takes focus.
window.scrollTo = vi.fn()
