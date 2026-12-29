import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createPinia, setActivePinia } from 'pinia'

test('player advances manually and on ended, then stops at newest episode', async t => {
  const server = await createServer({ server: { middlewareMode: true, ws: false, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } })
  t.after(() => server.close())
  let audio
  class TestAudio extends EventTarget {
    constructor() { super(); audio = this }
    pause() {}
    removeAttribute() { this.src = '' }
    load() {}
    async play() { this.currentSrc = this.src; this.ended = false }
    finish() { this.ended = true; this.dispatchEvent(new Event('ended')) }
  }
  globalThis.Audio = TestAudio
  t.after(() => { delete globalThis.Audio })
  const { usePlayerStore } = await server.ssrLoadModule('/src/stores/player.ts')
  const episodes = [3, 2, 1].map(id => ({ id, seriesId: 7, date: '2025-01-0' + id, source: String(id) }))
  for (const order of [episodes, [...episodes].reverse()]) {
    setActivePinia(createPinia())
    const player = usePlayerStore()
    await player.toggle(episodes[2], order)
    await player.next()
    assert.equal(player.currentId, 2)
    audio.finish()
    await Promise.resolve()
    assert.equal(player.currentId, 3)
    assert.equal(player.status, 'playing')
    assert.equal(player.nextEpisode, undefined)
    audio.finish()
    await player.next()
    assert.equal(player.status, 'idle')
    assert.equal(player.currentId, 3)
  }
})
