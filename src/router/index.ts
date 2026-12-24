import { createRouter, createWebHistory, START_LOCATION } from 'vue-router'
import { jumpToPageTarget, waitForPageAnchor, waitForRestorableScroll } from '@/utils/pageScroll'
import { cancelWheelInertia } from '@/utils/wheelScroll'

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
            path: '/newspapers',
            name: 'newspapers',
            component: () => import('@/pages/NewspapersPage.vue')
        },
        {
            path: '/newspapers/:id',
            name: 'newspaper',
            component: () => import('@/pages/NewspaperPage.vue'),
            props: true
        },
        {path: '/topics/:topic(study|science|daily|entertainment)', name: 'topic', props: true, component: () => import('@/pages/TopicPage.vue')},
        {path: '/stories', name: 'stories', component: () => import('@/pages/StoriesPage.vue')},
        {path: '/about', name: 'about', component: () => import('@/pages/AboutPage.vue')},
        {
            path: '/search',
            name: 'search',
            component: () => import('@/pages/SectionPage.vue'),
            props: {section: 'Поиск'}
        },
        {path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/pages/NotFoundPage.vue')},
    ],
})

router.beforeEach(to => {
    cancelWheelInertia()
    pendingScroll?.abort()
    if (to.name === 'about' && to.query.tab === 'official') {
        const query = { ...to.query }
        delete query.tab
        return { name: 'about', query, hash: '#official' }
    }
})

export default router
