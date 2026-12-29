import {test} from 'node:test'
import assert from 'node:assert/strict'
import {playbackResume, readPlaybackResume, writePlaybackResume, playbackResumeKey} from '../src/utils/playbackResume.ts'

const episode = {
    id: 2, seriesId: 7, title: 'Второй выпуск', series: 'Проверочная серия', date: '2026-01-02',
    source: 'https://mbradio.ru/audio.wav', cover: 'https://mbradio.ru/image.jpg', description: 'Описание',
}
function memoryStorage() {
    const values = new Map()
    return {getItem: key => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key)}
}

test('resume persists only the necessary validated episode identity and position', () => {
    const storage = memoryStorage()
    const record = playbackResume(episode, 25.75)
    assert.deepEqual(record, {version: 1, episode: {id: 2, seriesId: 7, title: episode.title, series: episode.series, date: episode.date, source: episode.source}, position: 25.75})
    writePlaybackResume(storage, record)
    assert.deepEqual(readPlaybackResume(storage), record)
    writePlaybackResume(storage, undefined)
    assert.equal(readPlaybackResume(storage), undefined)
})

test('resume rejects malformed, unsafe, legacy-version and nonfinite records', () => {
    for (const patch of [{id: 0}, {seriesId: '7'}, {source:'javascript:alert(1)'}, {source:'relative.wav'}, {source:'https://user:secret@example.com/audio'}, {title:''}, {date:'not-a-date'}]) {
        assert.equal(playbackResume({...episode, ...patch}, 10), undefined)
    }
    for (const position of [-1, NaN, Infinity, '25']) assert.equal(playbackResume(episode, position), undefined)
    const storage = memoryStorage()
    for (const raw of ['{', 'null', '[]', JSON.stringify({...playbackResume(episode, 10), version: 2})]) {
        storage.setItem(playbackResumeKey, raw)
        assert.equal(readPlaybackResume(storage), undefined)
    }
})

test('blocked storage never makes resume or playback throw', () => {
    const blocked = () => { throw new Error('Storage disabled') }
    const storage = {getItem: blocked, setItem: blocked, removeItem: blocked}
    assert.equal(readPlaybackResume(storage), undefined)
    assert.doesNotThrow(() => writePlaybackResume(storage, playbackResume(episode, 10)))
    assert.doesNotThrow(() => writePlaybackResume(storage, undefined))
    assert.doesNotThrow(() => writePlaybackResume(undefined, playbackResume(episode, 10)))
})
