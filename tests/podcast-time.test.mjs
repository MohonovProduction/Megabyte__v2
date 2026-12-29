import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatPodcastTime } from '../src/utils/podcastTime.ts'

test('podcast time is MM:SS under an hour and H:MM:SS afterwards', () => {
  for (const [seconds, expected] of [[0,'00:00'],[4.9,'00:04'],[60,'01:00'],[599,'09:59'],[3599,'59:59'],[3600,'1:00:00'],[3827,'1:03:47'],[36000,'10:00:00']]) {
    assert.equal(formatPodcastTime(seconds), expected)
  }
  for (const invalid of [-1, NaN, Infinity, -Infinity]) assert.equal(formatPodcastTime(invalid), '00:00')
})
