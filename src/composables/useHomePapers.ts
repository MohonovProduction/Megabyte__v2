import { onScopeDispose, reactive } from 'vue'
import { fetchPapers } from '@/api/content'
import type { Paper } from '@/types/content'
import { publishedReleases } from '@/utils/latestRelease'

type Format = 'newspaper' | 'newton'
export type HomePaperSnapshot = { first?: Paper; releases: Paper[]; archive?: Paper[]; loading: boolean; error: boolean }

export function useHomePapers() {
  const papers = reactive<Record<Format, HomePaperSnapshot>>({
    newspaper: { releases: [], loading: true, error: false },
    newton: { releases: [], loading: true, error: false },
  })
  const controller = new AbortController()
  onScopeDispose(() => controller.abort())

  async function load(type: Format) {
    const state = papers[type]
    state.loading = true
    state.error = false
    let offset = 0
    const candidates: Paper[] = []
    try {
      while (!controller.signal.aborted) {
        // NewTone needs an exact published count and stable pagination excluding the featured issue.
        // Collect only its small metadata catalogue; covers still load on demand.
        const page = await fetchPapers(type, offset, type === 'newton' ? 100 : 6, controller.signal)
        candidates.push(...publishedReleases(page.items))
        if ((type !== 'newton' && candidates.length >= 5) || page.nextOffset === null || page.nextOffset <= offset) break
        offset = page.nextOffset
      }
    } catch {
      state.error = !controller.signal.aborted
    } finally {
      const unique = publishedReleases([...new Map(candidates.map(item => [item.id, item])).values()])
      state.releases = unique.slice(0, 5)
      if (type === 'newton') state.archive = state.error ? undefined : unique.slice(1)
      state.first = state.releases[0]
      state.loading = false
    }
  }

  void load('newspaper')
  void load('newton')
  return { papers, retryPaper: load }
}
