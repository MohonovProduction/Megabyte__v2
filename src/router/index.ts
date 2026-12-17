import {createRouter, createWebHistory} from 'vue-router'

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    scrollBehavior(to, _from, savedPosition) {
        if (savedPosition) return {...savedPosition, behavior: 'instant'}
        if (to.hash) return {
            el: to.hash,
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        }
        return {top: 0, behavior: 'instant'}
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

export default router
