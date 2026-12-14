import test from 'node:test'
import assert from 'node:assert/strict'
import { supportsViewTransitions } from '../src/lib/viewTransitions.js'

test('supportsViewTransitions is false in Node (no document)', () => {
  assert.equal(supportsViewTransitions(), false)
})
