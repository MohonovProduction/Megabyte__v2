/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_API_BASE_URL?: string
    readonly VITE_ARTICLE_VIEWS_ORIGIN?: string
}

interface ImportMeta {
    readonly env: ImportMetaEnv
}

declare module 'virtual:editorial-typography.css'
