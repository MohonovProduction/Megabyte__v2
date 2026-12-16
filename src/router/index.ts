import {createRouter, createWebHistory} from 'vue-router'

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    scrollBehavior: () => ({top: 0}),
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
            component: () => import('@/pages/SectionPage.vue'),
            props: {section: 'Подкасты'}
        },
        {
            path: '/podcasts/:id',
            name: 'podcast',
            component: () => import('@/pages/SectionPage.vue'),
            props: {section: 'Подкаст'}
        },
        {
            path: '/newspapers',
            name: 'newspapers',
            component: () => import('@/pages/SectionPage.vue'),
            props: {section: 'На бумаге'}
        },
        {
            path: '/newspapers/:id',
            name: 'newspaper',
            component: () => import('@/pages/SectionPage.vue'),
            props: {section: 'Выпуск'}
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
