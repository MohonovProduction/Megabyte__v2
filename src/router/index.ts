import { createRouter, createWebHistory } from 'vue-router'
import { jumpToPageTarget, waitForPageAnchor, waitForRestorableScroll } from '@/utils/pageScroll'
import { cancelWheelInertia } from '@/utils/wheelScroll'

let pendingScroll: AbortController | undefined

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    async scrollBehavior(to, _from, savedPosition) {
        cancelWheelInertia()
        pendingScroll?.abort()
        if (!savedPosition && !to.hash) return { top: 0, behavior: 'instant' }

        const controller = new AbortController()
        pendingScroll = controller
        try {
            if (savedPosition) {
                await waitForRestorableScroll(savedPosition.top, controller)
                if (!controller.signal.aborted) cancelWheelInertia()
                return controller.signal.aborted ? false : { ...savedPosition, behavior: 'instant' }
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
        {path: '/about', name: 'about', component: () => import('@/pages/SectionPage.vue'), props: {section: 'О нас'}},
        {
            path: '/search',
            name: 'search',
            component: () => import('@/pages/SectionPage.vue'),
            props: {section: 'Поиск'}
        },
        {path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/pages/NotFoundPage.vue')},
    ],
})

router.beforeEach(() => {
    cancelWheelInertia()
    pendingScroll?.abort()
})

export default router
