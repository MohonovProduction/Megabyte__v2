import {createRequire} from 'node:module'
import {fileURLToPath, URL} from 'node:url'
import {seoPlugin} from './seoPlugin'
import {defineConfig, loadEnv, type Plugin} from 'vite'
import vue from '@vitejs/plugin-vue'

const require = createRequire(import.meta.url)

function editorialTypography(): Plugin {
    const virtual = 'virtual:editorial-typography.css'
    const resolved = '\0' + virtual
    const Typography = require('typography')
    const typography = new Typography({
        includeNormalize: false,
        headerFontFamily: ['Evolventa', 'Commissioner', 'system-ui', 'sans-serif'],
        bodyFontFamily: ['Commissioner', 'system-ui', 'sans-serif'],
        overrideStyles: () => ({p: {marginBottom: 0}}),
    })
    const styles = typography.toJSON()

    const roles = [
        [':where(#app h1)', 'h1', '--type-display'],
        [':where(#app h2)', 'h2', '--type-reader-heading'],
        [':where(#app h3)', 'h3', '--type-card'],
        [':where(#app h4, #app h5, #app h6)', 'h4', '--type-compact'],
        [':where(#app p)', 'p', '--type-body'],
        ['.editorial-home .editorial-section__heading', 'h2', '--type-section'],
        ['.editorial-home .editorial-card__title', 'h3', '--type-card'],
        ['.editorial-home .editorial-card--featured .editorial-card__title', 'h1', '--type-display'],
        ['.editorial-home .editorial-card--compact .editorial-card__title', 'h3', '--type-compact'],
        ['.editorial-home .editorial-card__copy p', 'p', '--type-body'],
        ['.reader-prose p', 'p', '--type-reader'],
    ] as const

    const css = roles.map(([selector, element, token]) => {
        const {marginTop, marginBottom, textRendering} = styles[element]
        return `${selector} {
      margin-top: ${marginTop};
      margin-bottom: ${element === 'p' ? marginBottom : '0'};
      ${textRendering ? `text-rendering: ${textRendering};` : ''}
      font: var(${token});
    }`
    }).join('\n')

    return {
        name: 'megabyte-editorial-typography',
        resolveId: (id) => id === virtual ? resolved : undefined,
        load: (id) => id === resolved ? css : undefined,
    }
}

export default defineConfig(({mode}) => ({
    plugins: [vue(), editorialTypography(), mode !== 'showcase' &&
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
