import {expect, test, type Page, type Route} from '@playwright/test'
import {playbackResumeKey} from '../../src/utils/playbackResume'
import type {PlaybackResume} from '../../src/utils/playbackResume'

const cors = {'Access-Control-Allow-Origin': '*'}
const series = {
    id: 7, title: 'Проверочная серия', description: 'Тест восстановления', episodes_count: 2,
    series: [2, 1].map(id => ({
        id, title: 'Проверочный выпуск ' + id, releaseDate: '2026-12-0' + id,
        source: 'https://mbradio.ru/fixture-resume-' + id + '.wav',
    })),
}

function silentAudio(seconds = 60) {
    const rate = 8000, dataLength = rate * seconds * 2
    const wav = Buffer.alloc(44 + dataLength)
    wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4)
    wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16)
    wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22)
    wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28)
    wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34)
    wav.write('data', 36); wav.writeUInt32LE(dataLength, 40)
    return wav
}

async function fulfillAudio(route: Route, seconds = 60) {
    const body = silentAudio(seconds)
    const headers = {...cors, 'Accept-Ranges':'bytes','Cache-Control':'no-store','Access-Control-Expose-Headers':'Accept-Ranges, Content-Range, Content-Length'}
    const range = /^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range ?? '')
    if (range) {
        const start = Number(range[1]), end = range[2] ? Math.min(Number(range[2]),body.length-1) : body.length-1
        if (start >= body.length) return route.fulfill({status:416,headers:{...headers,'Content-Range':'bytes */'+body.length}})
        return route.fulfill({status:206,body:body.subarray(start,end+1),contentType:'audio/wav',headers:{...headers,'Content-Range':`bytes ${start}-${end}/${body.length}`}})
    }
    await route.fulfill({body,contentType:'audio/wav',headers})
}

async function fixture(page: Page) {
    await page.route('https://mbradio.ru/api/**', route => {
        const path = new URL(route.request().url()).pathname
        return route.fulfill({json: path === '/api/podcasts/7' ? series :
            path === '/api/podcasts/' ? {count: 1, next: null, results: [series]} : {count: 0, next: null, results: []}, headers: cors})
    })
    await page.route('https://mbradio.ru/fixture-resume-*.wav', route => fulfillAudio(route))
    // Observe real playback calls and the actual native Audio elements without
    // substituting a fake media engine.
    await page.addInitScript(() => {
        const probe = {plays: 0, audio: [] as HTMLAudioElement[], audibleTimes: [] as number[]}
        Object.assign(window, {resumeProbe: probe})
        const original = HTMLMediaElement.prototype.play
        HTMLMediaElement.prototype.play = function () {
            probe.plays++
            if (this instanceof HTMLAudioElement && !probe.audio.includes(this)) {
                probe.audio.push(this)
                for (const event of ['playing','timeupdate','volumechange']) {
                    this.addEventListener(event, () => {
                        if (!this.paused && !this.muted) probe.audibleTimes.push(this.currentTime)
                    })
                }
            }
            return original.call(this)
        }
    })
}

const readSaved = (page: Page) => page.evaluate(key => {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) as PlaybackResume : null
}, playbackResumeKey)
const playCalls = (page: Page) => page.evaluate(() => (window as unknown as {resumeProbe: {plays:number}}).resumeProbe.plays)
const player = (page: Page) => page.locator('.mini-player')
const slider = (page: Page) => player(page).getByRole('slider')

test('a played, seeked and paused episode restores after reload without autoplay; next and close use the restored queue', async ({page}) => {
    await fixture(page)
    await page.goto('/podcasts/7', {waitUntil:'domcontentloaded'})
    // Restore the older episode so next must be rebuilt from the server.
    await page.getByRole('button', {name:'Воспроизвести: Проверочный выпуск 1'}).click()
    await expect(player(page).getByRole('button', {name:'Пауза: Проверочный выпуск 1'})).toBeVisible()
    await expect(slider(page)).toBeVisible()
    await player(page).getByRole('button', {name:'Пауза: Проверочный выпуск 1'}).click()
    await slider(page).press('Home')
    for (let i=0; i<5; i++) await slider(page).press('ArrowRight')
    await expect.poll(async () => (await readSaved(page))?.position).toBe(25)

    await page.reload()
    await expect(player(page).getByRole('button', {name:'Воспроизвести: Проверочный выпуск 1'})).toBeVisible()
    await expect(slider(page)).toHaveAttribute('aria-valuenow','25')
    await expect(player(page).getByRole('button', {name:'Следующий выпуск'})).toBeEnabled()
    expect(await playCalls(page)).toBe(0)
    expect(await readSaved(page)).toMatchObject({position:25, episode:{id:1,seriesId:7}})
    await player(page).getByRole('button', {name:'Воспроизвести: Проверочный выпуск 1'}).click()
    await expect(player(page).getByRole('button', {name:'Пауза: Проверочный выпуск 1'})).toBeVisible()
    await expect.poll(async () => Number(await slider(page).getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(25)
    await player(page).getByRole('button', {name:'Следующий выпуск'}).click()
    await expect(player(page).getByRole('button', {name:'Пауза: Проверочный выпуск 2'})).toBeVisible()
    await expect.poll(async () => (await readSaved(page))?.episode.id).toBe(2)
    // An obsolete element cannot update the new track or its persisted data.
    await page.evaluate(() => {
        const audio = (window as unknown as {resumeProbe:{audio:HTMLAudioElement[]}}).resumeProbe.audio[0]!
        audio.dispatchEvent(new Event('timeupdate'))
        audio.dispatchEvent(new Event('error'))
        audio.dispatchEvent(new Event('ended'))
    })
    await expect(player(page).getByRole('button', {name:'Пауза: Проверочный выпуск 2'})).toBeVisible()
    expect((await readSaved(page))?.episode.id).toBe(2)
    await player(page).getByRole('button', {name:'Закрыть плеер'}).click()
    await expect(player(page)).toHaveCount(0)
    expect(await readSaved(page)).toBeNull()
    await page.reload()
    await expect(player(page)).toHaveCount(0)
})

test('delayed resume metadata keeps the saved position even across a second reload', async ({page}) => {
    await fixture(page)
    await page.addInitScript(({key,episode}) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({version:1,episode,position:30}))
    }, {key:playbackResumeKey,episode:{...series.series[0],seriesId:7,series:series.title,date:series.series[0]!.releaseDate}})
    let release!: () => void
    const gate = new Promise<void>(resolve => { release=resolve })
    await page.route('https://mbradio.ru/fixture-resume-2.wav', async route => {
        await gate
        try { await fulfillAudio(route) } catch { /* First document may have reloaded. */ }
    })
    await page.goto('/podcasts/7', {waitUntil:'domcontentloaded'})
    await expect(player(page).getByRole('button', {name:'Воспроизвести: Проверочный выпуск 2'})).toBeVisible()
    expect(await readSaved(page)).toMatchObject({position:30})
    expect(await playCalls(page)).toBe(0)
    // pagehide flush must preserve 30, not the initial zero of the unloaded element.
    await page.reload({waitUntil:'domcontentloaded'})
    await expect(player(page).getByRole('button', {name:'Воспроизвести: Проверочный выпуск 2'})).toBeVisible()
    expect(await readSaved(page)).toMatchObject({position:30})
    release()
    await expect(slider(page)).toHaveAttribute('aria-valuenow','30')
    expect(await playCalls(page)).toBe(0)
})

test('a finished episode is not resumed at the end and a showcase never changes the real resume record', async ({page}) => {
    await fixture(page)
    let short = true
    await page.route('https://mbradio.ru/fixture-resume-2.wav', route=>fulfillAudio(route,short?4:60))
    await page.goto('/podcasts/7', {waitUntil:'domcontentloaded'})
    await page.getByRole('button', {name:'Слушать последний выпуск: Проверочный выпуск 2'}).click()
    await expect(player(page).getByRole('button', {name:'Пауза: Проверочный выпуск 2'})).toBeVisible()
    await expect(slider(page)).toBeVisible()
    // Let the real media reach its end, rather than relying on an exact-end
    // seek, which WebKit may clamp to the final decodable sample.
    await expect(player(page).getByRole('button', {name:'Воспроизвести: Проверочный выпуск 2'})).toBeVisible({timeout:10_000})
    await expect.poll(() => readSaved(page)).toBeNull()
    short = false
    await page.reload()
    await expect(player(page)).toHaveCount(0)

    await page.getByRole('button', {name:'Слушать последний выпуск: Проверочный выпуск 2'}).click()
    await expect(player(page).getByRole('button', {name:'Пауза: Проверочный выпуск 2'})).toBeVisible()
    await player(page).getByRole('button', {name:'Пауза: Проверочный выпуск 2'}).click()
    await page.goto('/showcase.html')
    const before = await readSaved(page)
    expect(before?.episode.id).toBe(2)
    await page.locator('#podcast-covers').scrollIntoViewIfNeeded()
    await expect(page.locator('#podcast-covers .podcast-timeline').first()).toBeVisible()
    expect(await readSaved(page)).toEqual(before)
})

test('playback works normally with malformed and unavailable resume storage', async ({page}) => {
    await fixture(page)
    await page.addInitScript(key => {
        localStorage.setItem(key,'{"version":1,"episode":{"source":"javascript:alert(1)"},"position":10}')
        const original = Storage.prototype.setItem
        Storage.prototype.setItem = function(name, value) {
            if (name === key) throw new DOMException('Disabled', 'QuotaExceededError')
            return original.call(this,name,value)
        }
    }, playbackResumeKey)
    await page.goto('/podcasts/7', {waitUntil:'domcontentloaded'})
    await expect(player(page)).toHaveCount(0)
    await page.getByRole('button', {name:'Слушать последний выпуск: Проверочный выпуск 2'}).click()
    await expect(player(page).getByRole('button', {name:'Пауза: Проверочный выпуск 2'})).toBeVisible()
    await player(page).getByRole('button', {name:'Закрыть плеер'}).click()
    await expect(player(page)).toHaveCount(0)
})

test('an immediate resume click waits for the real seek before any audible playback', async ({page}) => {
    await fixture(page)
    await page.addInitScript(({key,episode}) => {
        localStorage.setItem(key,JSON.stringify({version:1,episode,position:30}))
    }, {key:playbackResumeKey,episode:{...series.series[0],seriesId:7,series:series.title,date:series.series[0]!.releaseDate}})
    let release!: () => void
    const gate = new Promise<void>(resolve => { release=resolve })
    await page.route('https://mbradio.ru/fixture-resume-2.wav', async route => {
        await gate
        await fulfillAudio(route)
    })
    await page.goto('/podcasts/7', {waitUntil:'domcontentloaded'})
    await player(page).getByRole('button', {name:'Воспроизвести: Проверочный выпуск 2'}).click()
    await expect(player(page).getByRole('button', {name:'Отменить загрузку: Проверочный выпуск 2'})).toBeVisible()
    expect(await playCalls(page)).toBe(1)
    expect(await readSaved(page)).toMatchObject({position:30})
    const muted = await page.evaluate(() => (window as unknown as {resumeProbe:{audio:HTMLAudioElement[]}}).resumeProbe.audio[0]?.muted)
    expect(muted).toBe(true)
    release()
    await expect(player(page).getByRole('button', {name:'Пауза: Проверочный выпуск 2'})).toBeVisible()
    await expect.poll(() => page.evaluate(() => {
        const probe = (window as unknown as {resumeProbe:{audio:HTMLAudioElement[],audibleTimes:number[]}}).resumeProbe
        return {audible:!probe.audio[0]!.muted && !probe.audio[0]!.paused,valid:probe.audibleTimes.length > 0 && probe.audibleTimes.every(time=>time>=29.9)}
    })).toEqual({audible:true,valid:true})
})

test('an unplayed replacement that is cancelled or fails does not overwrite the last actually played episode', async ({page}) => {
    await fixture(page)
    await page.goto('/podcasts/7', {waitUntil:'domcontentloaded'})
    await page.getByRole('button', {name:'Воспроизвести: Проверочный выпуск 1'}).click()
    await expect(player(page).getByRole('button', {name:'Пауза: Проверочный выпуск 1'})).toBeVisible()
    await expect(slider(page)).toBeVisible()
    await player(page).getByRole('button', {name:'Пауза: Проверочный выпуск 1'}).click()
    await slider(page).press('Home')
    await slider(page).press('ArrowRight')
    await expect.poll(async () => (await readSaved(page))?.position).toBe(5)

    let release!: () => void
    const gate = new Promise<void>(resolve => { release=resolve })
    await page.route('https://mbradio.ru/fixture-resume-2.wav', async route => {
        await gate
        try { await route.abort() } catch { /* Cancelled native request. */ }
    })
    await player(page).getByRole('button', {name:'Следующий выпуск'}).click()
    await expect(player(page).getByRole('button', {name:'Отменить загрузку: Проверочный выпуск 2'})).toBeVisible()
    await player(page).getByRole('button', {name:'Отменить загрузку: Проверочный выпуск 2'}).click()
    await expect(player(page).getByRole('button', {name:'Воспроизвести: Проверочный выпуск 2'})).toBeVisible()
    expect(await readSaved(page)).toMatchObject({position:5,episode:{id:1}})
    release()
    await player(page).getByRole('button', {name:'Воспроизвести: Проверочный выпуск 2'}).click()
    await expect(player(page).getByRole('button', {name:'Повторить воспроизведение: Проверочный выпуск 2'})).toBeVisible()
    expect(await readSaved(page)).toMatchObject({position:5,episode:{id:1}})
    await page.reload()
    await expect(player(page).getByRole('button', {name:'Воспроизвести: Проверочный выпуск 1'})).toBeVisible()
    await expect(slider(page)).toHaveAttribute('aria-valuenow','5')
    await player(page).getByRole('button', {name:'Закрыть плеер'}).click()
    expect(await readSaved(page)).toBeNull()
})

test('a reload during active playback flushes the most recent position and starts paused', async ({page}) => {
    await fixture(page)
    await page.goto('/podcasts/7', {waitUntil:'domcontentloaded'})
    await page.getByRole('button', {name:'Слушать последний выпуск: Проверочный выпуск 2'}).click()
    await expect(player(page).getByRole('button', {name:'Пауза: Проверочный выпуск 2'})).toBeVisible()
    await expect(slider(page)).toBeVisible()
    for (let i=0; i<3; i++) await slider(page).press('ArrowRight')
    await expect.poll(async () => Number(await slider(page).getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(15)
    const previousPosition = Number(await slider(page).getAttribute('aria-valuenow'))
    await page.reload()
    await expect(player(page).getByRole('button', {name:'Воспроизвести: Проверочный выпуск 2'})).toBeVisible()
    await expect.poll(async () => Number(await slider(page).getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(previousPosition)
    expect(await playCalls(page)).toBe(0)
})

for (const mode of ['deleted','changed','missing-series','beyond-duration','metadata-error','transient-catalog-error'] as const) {
    test(`restore handles ${mode} without replaying unavailable or invalid data`, async ({page}) => {
        await fixture(page)
        await page.addInitScript(({key,episode,position}) => {
            if (!sessionStorage.getItem('resume-seeded')) {
                localStorage.setItem(key,JSON.stringify({version:1,episode,position}))
                sessionStorage.setItem('resume-seeded','true')
            }
        }, {key:playbackResumeKey,episode:{...series.series[0],seriesId:7,series:series.title,date:series.series[0]!.releaseDate},position:mode==='beyond-duration'?90:30})
        if (mode === 'deleted' || mode === 'changed') {
            const episodes=mode==='deleted'?series.series.slice(1):[{...series.series[0],source:'https://mbradio.ru/replaced.wav'},series.series[1]]
            await page.route('https://mbradio.ru/api/podcasts/7',route=>route.fulfill({json:{...series,series:episodes},headers:cors}))
        }
        if (mode==='missing-series' || mode==='transient-catalog-error') {
            await page.route('https://mbradio.ru/api/podcasts/7',route=>route.fulfill({status:mode==='missing-series'?404:503,json:{},headers:cors}))
        }
        if (mode==='metadata-error') {
            await page.route('https://mbradio.ru/fixture-resume-2.wav',route=>route.fulfill({body:'Not audio',contentType:'text/plain',headers:cors}))
        }
        await page.goto('/podcasts/7',{waitUntil:'domcontentloaded'})
        if (mode==='transient-catalog-error') {
            await expect(slider(page)).toHaveAttribute('aria-valuenow','30')
            expect(await readSaved(page)).toMatchObject({position:30})
            expect(await playCalls(page)).toBe(0)
            return
        }
        if (mode==='metadata-error') await expect(player(page).getByRole('button',{name:'Повторить воспроизведение: Проверочный выпуск 2'})).toBeVisible()
        await expect.poll(()=>readSaved(page)).toBeNull()
        expect(await playCalls(page)).toBe(0)
        await page.reload()
        await expect(player(page)).toHaveCount(0)
    })
}

test('a stale saved source cannot start audible playback while the catalog validation is pending', async ({page}) => {
    await fixture(page)
    await page.addInitScript(({key,episode}) => {
        localStorage.setItem(key,JSON.stringify({version:1,episode,position:30}))
    }, {key:playbackResumeKey,episode:{...series.series[0],seriesId:7,series:series.title,date:series.series[0]!.releaseDate}})
    let release!: () => void
    const gate = new Promise<void>(resolve => { release=resolve })
    await page.route('https://mbradio.ru/api/podcasts/7',async route=>{
        await gate
        await route.fulfill({json:{...series,series:series.series.slice(1)},headers:cors})
    })
    await page.goto('/podcasts/7',{waitUntil:'domcontentloaded'})
    await player(page).getByRole('button',{name:'Воспроизвести: Проверочный выпуск 2'}).click()
    await expect(player(page).getByRole('button',{name:'Отменить загрузку: Проверочный выпуск 2'})).toBeVisible()
    expect(await playCalls(page)).toBe(1)
    // The real native play promise may already have resolved, but it is muted
    // and still must not enter the application's playing state.
    expect(await page.evaluate(()=> (window as unknown as {resumeProbe:{audio:HTMLAudioElement[]}}).resumeProbe.audio[0]!.muted)).toBe(true)
    release()
    await expect(player(page)).toHaveCount(0)
    expect(await readSaved(page)).toBeNull()
    expect(await page.evaluate(()=> (window as unknown as {resumeProbe:{audibleTimes:number[]}}).resumeProbe.audibleTimes)).toEqual([])
})

test('cancel and retry an early resume without losing its pending timestamp', async ({page}) => {
    await fixture(page)
    await page.addInitScript(({key,episode}) => {
        localStorage.setItem(key,JSON.stringify({version:1,episode,position:30}))
    }, {key:playbackResumeKey,episode:{...series.series[0],seriesId:7,series:series.title,date:series.series[0]!.releaseDate}})
    let release!: () => void
    const gate = new Promise<void>(resolve => { release=resolve })
    await page.route('https://mbradio.ru/fixture-resume-2.wav',async route=>{
        await gate
        try { await fulfillAudio(route) } catch { /* Cancelled native request. */ }
    })
    await page.goto('/podcasts/7',{waitUntil:'domcontentloaded'})
    await player(page).getByRole('button',{name:'Воспроизвести: Проверочный выпуск 2'}).click()
    await expect(player(page).getByRole('button',{name:'Отменить загрузку: Проверочный выпуск 2'})).toBeVisible()
    await player(page).getByRole('button',{name:'Отменить загрузку: Проверочный выпуск 2'}).click()
    await expect(player(page).getByRole('button',{name:'Воспроизвести: Проверочный выпуск 2'})).toBeVisible()
    expect(await readSaved(page)).toMatchObject({position:30})
    await player(page).getByRole('button',{name:'Воспроизвести: Проверочный выпуск 2'}).click()
    release()
    await expect(player(page).getByRole('button',{name:'Пауза: Проверочный выпуск 2'})).toBeVisible()
    await expect.poll(async()=>Number(await slider(page).getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(30)
})
