import test from 'node:test'
import assert from 'node:assert/strict'
import { articleCover } from '../src/utils/articleCover.ts'

const src = 'https://storage.yandexcloud.net/megabyte-media/images/post/covers/%D0%90.jpg'

test('card candidates preserve the original URL and use the image optimizer', () => {
  const card = articleCover(src, 'card')
  assert.equal(new URL(card.src).searchParams.get('url'), src)
  assert.equal(new URL(card.src).searchParams.get('w'), '640')
  assert.match(card.srcset, /w=828&q=75 828w/)
  assert.notEqual(card.sizes, articleCover(src, 'featured').sizes)
})

test('unrelated and already optimized URLs are left untouched', () => {
  assert.equal(articleCover('https://example.com/photo.jpg', 'card'), undefined)
  assert.equal(articleCover(articleCover(src, 'card').src, 'card'), undefined)
})
