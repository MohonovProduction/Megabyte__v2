import {defineStore} from 'pinia'
import {shallowRef, shallowReactive, ref} from 'vue'
import {fetchPodcastChart} from '@/api/content'
import {fetchPodcastDuration, podcastDurationSource} from '@/api/podcastDuration'
import {publishedReleases} from '@/utils/latestRelease'
import type {Episode} from '@/types/content'

export const usePodcastChartStore = defineStore('podcast-chart', () => {
    const chart = shallowRef<Awaited<ReturnType<typeof fetchPodcastChart>>>()
    const loading = ref(false)
    const error = ref(false)
    const visibleLimits = shallowReactive(new Map<string, number>())
    const durations = shallowReactive(new Map<string, number>())
    const attempted = new Set<string>()
    const pending: { key: string; source: NonNullable<ReturnType<typeof podcastDurationSource>> }[] = []
    let activeRequests = 0

    function drainDurations() {
        while (activeRequests < 3 && pending.length) {
            const job = pending.shift()
            if (!job) return
            activeRequests++
            void fetchPodcastDuration(job.source).then(seconds => {
                if (seconds !== undefined) durations.set(job.key, seconds)
            }).finally(() => {
                activeRequests--
                drainDurations()
            })
        }
    }

    function loadDurations(episodes: readonly Episode[]) {
        for (const {source: key} of episodes) {
            if (attempted.has(key)) continue
            const source = podcastDurationSource(key)
            if (!source) continue
            attempted.add(key)
            pending.push({key, source})
        }
        drainDurations()
    }

    async function load(force = false) {
        if (loading.value || (!force && chart.value)) return
        loading.value = true
        error.value = false
        try {
            const result = await fetchPodcastChart()
            if (result.incomplete && chart.value) {
                // A partial retry can omit an entire existing series. Keep what has
                // already loaded until a complete response is available.
                const items = new Map(chart.value.items.map(episode => [episode.id, episode]))
                for (const episode of result.items) items.set(episode.id, episode)
                const merged = [...items.values()].sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || b.id - a.id)
                const releases = publishedReleases(merged).slice(0, 5)
                chart.value = {...result, items: merged, releases, latestPublished: releases.at(0)}
            } else {
                chart.value = result
            }
        } catch {
            error.value = true
        } finally {
            loading.value = false
        }
    }

    return {chart, loading, error, load, durations, loadDurations, visibleLimits}
})
