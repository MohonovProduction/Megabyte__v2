import test from 'node:test'
import assert from 'node:assert/strict'
import { metadata, sections } from '../src/utils/seo.ts'

const base = 'https://example.org/site/'
const og = base + 'social/og.png'
const twitter = base + 'social/twitter.png'

test('section metadata preserves deployment path and uses distinct previews', () => {
  for (const path of Object.keys(sections)) {
    const tags = metadata(path, base, og, twitter)
    assert.equal(tags['og:url'], base + (path ? path + '/' : ''))
    assert.equal(tags['og:image'], og)
    assert.equal(tags['twitter:image'], twitter)
    assert.equal(tags['twitter:card'], 'summary_large_image')
    assert.ok(tags.title && tags.description)
  }
})

test('article metadata uses the article title and cover and resets on navigation', () => {
  const page = metadata('publication/1', base, og, twitter, { title: 'Кино', cover: base + 'cover.jpg' })
  assert.equal(page['og:type'], 'article')
  assert.equal(page['twitter:title'], 'Кино — Мегабайт')
  assert.equal(page['og:image'], base + 'cover.jpg')
  assert.equal(metadata('', base, og, twitter)['og:type'], 'website')
})
