import {fileURLToPath, URL} from 'node:url'
import {seoPlugin} from './seoPlugin'
import {defineConfig, loadEnv} from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({mode}) => ({
    plugins: [vue(), mode !== 'showcase' &&
    seoPlugin(loadEnv(mode, process.cwd()).VITE_SITE_ORIGIN || 'https://mbradio.ru')],
    build: mode === 'showcase'
        ? {
            outDir: 'dist-showcase',
            rollupOptions: {input: fileURLToPath(new URL('./showcase.html', import.meta.url))},
        }
        : undefined,
    resolve: {
        alias: {'@': fileURLToPath(new URL('./src', import.meta.url))},
    },
}))
