import assert from 'node:assert/strict'
import {test} from 'node:test'
import {stories, fetchStories} from '../src/api/mocks/home.ts'

test('temporary story catalog supplies unique links and verified descriptions independently of hero paging', async()=>{
  assert.ok(stories.length>=4)
  assert.equal(new Set(stories.map(s=>s.href)).size, stories.length)
  for(const story of stories) {
    assert.equal(new URL(story.href).origin,'https://story.mbradio.ru')
    assert.ok(story.title.trim())
    assert.ok(story.description?.trim())
  }
  const first=await fetchStories(0,4)
  const next=await fetchStories(first.nextOffset,4)
  assert.deepEqual(first.items,stories.slice(0,4))
  assert.deepEqual(next.items,stories.slice(4,8))
  assert.equal(first.total,stories.length)
})
