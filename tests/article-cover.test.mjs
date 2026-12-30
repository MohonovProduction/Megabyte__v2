import test from 'node:test'
import assert from 'node:assert/strict'
import { articleCover, articleReaderCover, articlePhoto, avatarImage, deferReaderCoverOptimization, shouldTryReaderCoverOptimization, readerPhotoTargetWidth } from '../src/utils/responsiveImage.ts'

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

test('reader cover variants match the existing default and editorial cover widths', () => {
  const legacy = 'https://storage.yandexcloud.net/megabyte-media/images/post/3000/cover.jpg'
  const standard = articleReaderCover(legacy, 'default')
  const editorial = articleReaderCover(legacy, 'editorial')
  assert.match(standard.sizes, /960px/)
  assert.match(editorial.sizes, /1280px/)
  assert.equal(new URL(standard.src).searchParams.get('url'), legacy)
  assert.match(editorial.srcset, /2048w/)
})

test('reader photos use the prose measure, preserve escaping and cap known dimensions', () => {
  const modern = 'https://storage.yandexcloud.net/megabyte-media/images/editorjs/2026/12/%D0%90.JPG?key=one%2Ctwo'
  const preview = articlePhoto(modern, 2000)
  assert.equal(new URL(preview.src).searchParams.get('url'), modern)
  assert.match(preview.sizes, /650px/)
  assert.match(preview.srcset, /1920w/)
  // The actual API omits dimensions; responsive URL picks a physical width
  // without publishing untrue width descriptors on non-upscaled images.
  const phone = articlePhoto(modern, undefined, readerPhotoTargetWidth(390, 2))
  assert.equal(new URL(phone.src).searchParams.get('w'), '828')
  assert.equal(phone.srcset, undefined)
  assert.equal(new URL(articlePhoto(modern, undefined, readerPhotoTargetWidth(1440, 1)).src).searchParams.get('w'), '828')
  const small = articlePhoto(modern, 520)
  assert.match(small.sizes, /520px/)
  assert.match(small.srcset, /384w/)
  assert.ok(small.srcset.endsWith(`${modern} 520w`))
  assert.doesNotMatch(small.srcset, /640w/)
  assert.equal(articlePhoto(modern, 128), undefined)
  assert.ok(articlePhoto('https://mbradio.ru/images/post/3000/picture.jpg'))
  assert.ok(articlePhoto('https://megabyte-media.storage.yandexcloud.net/images/post/3000/photo.png'))
})

test('reader optimizer only accepts known public photographic paths', () => {
  for (const original of [
    'https://outside.invalid/images/post/3000/photo.jpg',
    'https://storage.yandexcloud.net.evil.invalid/megabyte-media/images/post/3000/photo.jpg',
    'https://storage.yandexcloud.net/other-bucket/images/post/3000/photo.jpg',
    'https://user:secret@storage.yandexcloud.net/megabyte-media/images/post/3000/photo.jpg',
    'https://storage.yandexcloud.net:8080/megabyte-media/images/post/3000/photo.jpg',
    'http://mbradio.ru/images/post/3000/photo.jpg',
    'https://mbradio.ru/images/post/3000/%2e%2e/%2e%2e/private.jpg',
    'https://mbradio.ru/images/post/3000/something%2fother.jpg',
    'https://mbradio.ru/images/post/3000/animation.gif',
    'https://mbradio.ru/images/post/3000/vector.svg',
    'https://mbradio.ru/_next/image?url=some.jpg&w=640&q=75',
    'data:image/png;base64,abc',
  ]) {
    assert.equal(articlePhoto(original), undefined, original)
    assert.equal(articleReaderCover(original, 'default'), undefined, original)
  }
})


test('temporary cross-origin cover failure is remembered without disabling inline optimization', () => {
  const now = 100_000
  assert.equal(shouldTryReaderCoverOptimization(now), true)
  deferReaderCoverOptimization(now)
  assert.equal(shouldTryReaderCoverOptimization(now + 1), false)
  assert.ok(articlePhoto(src))
  assert.equal(shouldTryReaderCoverOptimization(now + 5 * 60_000), true)
})
