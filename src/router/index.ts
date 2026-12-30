import { createRouter, createWebHistory, START_LOCATION } from 'vue-router'
import { jumpToPageTarget, waitForPageAnchor, waitForRestorableScroll } from '@/utils/pageScroll'
import { cancelWheelInertia } from '@/utils/wheelScroll'
import { legacyPaperType, paperCatalogPath, paperRoot } from '@/utils/paperRoutes'

let pendingScroll: AbortController | undefined

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    async scrollBehavior(to, from, savedPosition) {
        cancelWheelInertia()
        pendingScroll?.abort()
        // Vue Router can pass history.state.scroll on an initial load or reload,
        // not just after a real back/forward navigation.
        const initialHome = to.name === 'home' && from === START_LOCATION
        const backForwardLoad = initialHome
            && (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'back_forward'
        const restore = initialHome && !backForwardLoad ? null : savedPosition
        if (!restore && !to.hash) return { top: 0, behavior: 'instant' }

        const controller = new AbortController()
        pendingScroll = controller
        try {
            if (restore) {
                await waitForRestorableScroll(restore.top, controller)
                if (!controller.signal.aborted) cancelWheelInertia()
                return controller.signal.aborted ? false : { ...restore, behavior: 'instant' }
            }
            const anchor = await waitForPageAnchor(to.hash, controller)
            if (anchor && !controller.signal.aborted) jumpToPageTarget(anchor)
            return false
        } finally {
            if (pendingScroll === controller) pendingScroll = undefined
        }
    },
    routes: [
        {path: '/', name: 'home', component: () => import('@/pages/HomePage.vue')},
        {
            path: '/publication/:id',
            name: 'publication',
            component: () => import('@/pages/PublicationPage.vue'),
            props: true
        },
        {
            path: '/authors/:id',
            name: 'author',
            component: () => import('@/pages/AuthorPage.vue'),
            props: true
        },
        {
            path: '/podcasts',
            name: 'podcasts',
            component: () => import('@/pages/PodcastsPage.vue')
        },
        {
            path: '/podcasts/:id',
            name: 'podcast',
            component: () => import('@/pages/PodcastPage.vue'),
            props: true
        },
        {
            path: paperRoot,
            name: 'paper-materials',
            redirect: paperCatalogPath(),
            children: [
                {path: 'newspaper', name: 'paper-newspaper', meta: {paperType: 'newspaper'}, component: () => import('@/pages/NewspapersPage.vue')},
                {path: 'newtone', name: 'paper-newtone', meta: {paperType: 'newton'}, component: () => import('@/pages/NewspapersPage.vue')},
                {path: 'newspaper/:id', name: 'paper-newspaper-issue', meta: {paperType: 'newspaper', paperIssue: true}, component: () => import('@/pages/NewspaperPage.vue'), props: true},
                {path: 'newtone/:id', name: 'paper-newtone-issue', meta: {paperType: 'newton', paperIssue: true}, component: () => import('@/pages/NewspaperPage.vue'), props: true},
            ],
        },
        {
            path: '/newspapers',
            redirect: to => {
                const query = {...to.query}
                const type = legacyPaperType(query.tab)
                delete query.tab
                return {path: paperCatalogPath(type), query, hash: to.hash}
            },
        },
        {
            path: '/newspapers/:id',
            name: 'legacy-paper-issue',
            meta: {paperIssue: true},
            component: () => import('@/pages/NewspaperPage.vue'),
            props: true,
        },
        {path: '/topics/:topic(study|science|daily|entertainment)', name: 'topic', props: true, component: () => import('@/pages/TopicPage.vue')},
        {path: '/stories', name: 'stories', component: () => import('@/pages/StoriesPage.vue')},
        {path: '/about', name: 'about', component: () => import('@/pages/AboutPage.vue')},
        {path: '/legal', name: 'legal', component: () => import('@/pages/LegalPage.vue')},
        {path: '/articles', name: 'articles', component: () => import('@/pages/ArticlesPage.vue')},
        {path: '/search', name: 'search', redirect: {name: 'articles'}},
        {path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/pages/NotFoundPage.vue')},
    ],
})

router.beforeEach(to => {
    cancelWheelInertia()
    pendingScroll?.abort()
    if (to.name === 'about') {
        const legalAnchor = to.hash === '#official' || to.hash === '#cookie-policy-title'
        if (to.query.tab === 'official' || legalAnchor) {
            const query = { ...to.query }
            if (query.tab === 'official') delete query.tab
            return { name: 'legal', query, hash: legalAnchor ? to.hash : '#official' }
        }
    }
})

export default router
