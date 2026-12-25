import assert from 'node:assert/strict'
import { test } from 'node:test'
import { playbackAction } from '../src/utils/playbackAction.ts'
test('playback actions agree across icon and text presentations', () => {
  assert.deepEqual(playbackAction('idle', 'Слушать последний выпуск'), { icon: 'play_arrow', label: 'Воспроизвести', text: 'Слушать последний выпуск' })
  assert.equal(playbackAction('playing').icon, 'pause')
  assert.equal(playbackAction('loading').text, 'Отменить загрузку')
  assert.equal(playbackAction('error').label, 'Повторить воспроизведение')
  assert.equal(playbackAction('error', 'Слушать последний выпуск').text, 'Попробовать ещё раз')
})
