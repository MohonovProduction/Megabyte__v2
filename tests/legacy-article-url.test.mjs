import { test } from 'node:test'
import assert from 'node:assert/strict'
import { safeLegacyUrl } from '../src/utils/legacyArticleUrl.ts'

const base = 'https://mbradio.ru/publication/47'

test('legacy article links and images resolve relative and cross-origin HTTP(S) URLs', () => {
  assert.equal(safeLegacyUrl('/image/photo.jpg', base), 'https://mbradio.ru/image/photo.jpg')
  assert.equal(safeLegacyUrl('photo.jpg', base), 'https://mbradio.ru/publication/photo.jpg')
  assert.equal(safeLegacyUrl('#section', base), base + '#section')
  assert.equal(safeLegacyUrl('//media.example.org/image.jpg', base), 'https://media.example.org/image.jpg')
  assert.equal(safeLegacyUrl('http://media.example.org/image.jpg', base), 'http://media.example.org/image.jpg')
})

test('legacy URLs reject active protocols, embedded credentials and malformed values', () => {
  for (const value of [
    'javascript:alert(1)', 'java\nscript:alert(1)', ' data:text/html,hi', 'vbscript:alert(1)',
    'file:///etc/passwd', 'blob:https://mbradio.ru/foo', 'https://user:password@example.org/',
    'https://[bad', '', '  ', null,
  ]) assert.equal(safeLegacyUrl(value, base), undefined)
})
