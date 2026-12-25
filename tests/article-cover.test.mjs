import test from 'node:test'
import assert from 'node:assert/strict'
import { articleCover, avatarImage } from '../src/utils/responsiveImage.ts'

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

test('avatars use responsive portrait sizes only for profile images', () => {
  const avatar = src.replace('post/covers', 'users/profile')
  assert.equal(avatarImage(avatar, 'chip').sizes, '24px')
  assert.equal(avatarImage(avatar, 'option').sizes, '32px')
  assert.equal(avatarImage(avatar, 'portrait').sizes, '48px')
  assert.match(avatarImage(avatar, 'profile').srcset, /w=384&q=75 384w/)
  assert.equal(new URL(avatarImage(avatar, 'portrait').src).searchParams.get('url'), avatar)
  assert.equal(avatarImage(src, 'portrait'), undefined)
  assert.equal(avatarImage('https://example.com/avatar.jpg', 'profile'), undefined)
})
