import test from 'node:test'
import assert from 'node:assert/strict'
import { readScreenProfile, saveScreenProfile } from '../src/lib/screenProfile.js'

test('screen profile persists Android and desktop targets without changing device resolution', () => {
  const previous = {
    localStorage: globalThis.localStorage,
    document: globalThis.document,
    window: globalThis.window,
  }
  const values = new Map()
  const root = {
    dataset: {},
    style: { setProperty(name, value) { this[name] = value } },
    dispatchEvent() {},
  }
  globalThis.localStorage = {
    getItem(key) { return values.has(key) ? values.get(key) : null },
    setItem(key, value) { values.set(key, String(value)) },
  }
  globalThis.document = { documentElement: root }
  globalThis.window = { dispatchEvent() {} }

  try {
    assert.deepEqual(readScreenProfile(), { profile: 'auto', density: 'comfortable' })
    const mobile = saveScreenProfile({ profile: 'android-390', density: 'comfortable' })
    assert.deepEqual(mobile, { profile: 'android-390', density: 'comfortable' })
    assert.equal(root.dataset.screenDevice, 'android')
    assert.equal(root.style['--saip-design-width'], '390px')

    const desktop = saveScreenProfile({ profile: 'desktop-1440', density: 'compact' })
    assert.deepEqual(desktop, { profile: 'desktop-1440', density: 'compact' })
    assert.equal(root.dataset.screenDevice, 'desktop')
    assert.equal(root.dataset.screenDensity, 'compact')
    assert.equal(root.style['--saip-design-width'], '1440px')
    assert.deepEqual(readScreenProfile(), desktop)
  } finally {
    if (previous.localStorage === undefined) delete globalThis.localStorage
    else globalThis.localStorage = previous.localStorage
    if (previous.document === undefined) delete globalThis.document
    else globalThis.document = previous.document
    if (previous.window === undefined) delete globalThis.window
    else globalThis.window = previous.window
  }
})
