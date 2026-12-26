import test from 'node:test'
import assert from 'node:assert/strict'
import { paperCover } from '../src/utils/responsiveImage.ts'

const original = 'https://storage.yandexcloud.net/megabyte-media/pdf_covers/%D0%9D%D1%8C%D1%8E.jpg'

test('paper covers preserve original URL and generate widths for each layout', () => {
  const card = paperCover(original, 'card')
  assert.equal(new URL(card.src).searchParams.get('url'), original)
  assert.equal(new URL(card.src).searchParams.get('w'), '384')
  assert.match(card.srcset, /w=256&q=75 256w/)
  assert.match(card.srcset, /w=640&q=75 640w/)
  const hero = paperCover(original, 'hero')
  assert.notEqual(hero.sizes, card.sizes)
  const reader = paperCover(original, 'reader')
  assert.notEqual(reader.sizes, hero.sizes)
  assert.match(reader.srcset, /w=1920&q=75 1920w/)
  assert.equal(new URL(reader.src).searchParams.get('w'), '1080')
})

test('paper covers optimize only approved public storage paths', () => {
  const bucketHost = 'https://megabyte-media.storage.yandexcloud.net/pdf_covers/cover.png'
  assert.equal(new URL(paperCover(bucketHost, 'card').src).searchParams.get('url'), bucketHost)
  for (const src of [
    paperCover(original, 'card').src,
    'https://example.com/pdf_covers/cover.jpg',
    'https://storage.yandexcloud.net/megabyte-media/pdf/paper.pdf',
    'https://storage.yandexcloud.net/megabyte-media/pdf_covers/../pdf/paper.pdf',
    'https://storage.yandexcloud.net.evil.example/megabyte-media/pdf_covers/a.jpg',
    'https://user@storage.yandexcloud.net/megabyte-media/pdf_covers/cover.jpg',
    'http://storage.yandexcloud.net/megabyte-media/pdf_covers/cover.jpg',
    'not a URL'
  ]) assert.equal(paperCover(src, 'reader'), undefined)
})
