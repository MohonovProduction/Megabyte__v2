import { onScopeDispose, reactive } from 'vue'
import { fetchPapers } from '@/api/content'
import type { Paper } from '@/types/content'
import { publishedReleases } from '@/utils/latestRelease'

type Format = 'newspaper' | 'newton'
export type HomePaperSnapshot = { first?: Paper; releases: Paper[]; loading: boolean; error: boolean }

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
        const page = await fetchPapers(type, offset, 6, controller.signal)
        candidates.push(...publishedReleases(page.items))
        if (candidates.length >= 5 || page.nextOffset === null || page.nextOffset <= offset) break
        offset = page.nextOffset
      }
    } catch {
      state.error = !controller.signal.aborted
    } finally {
      state.releases = publishedReleases(candidates).slice(0, 5)
      state.first = state.releases[0]
      state.loading = false
    }
  }

  void load('newspaper')
  void load('newton')
  return { papers, retryPaper: load }
}
