import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import type {Plugin} from 'vite'
import {metadata, sections} from './src/utils/seo'

export function seoPlugin(origin: string): Plugin {
    let base: string
    let og: string
    let twitter: string

    function head(path: string) {
        const {title, ...tags} = metadata(path, base, og, twitter)
        const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
        return [
            '<title>' + escape(title) + '</title>',
            '<link rel="canonical" href="' + escape(tags['og:url']) + '">',
            ...Object.entries(tags).map(([key, value]) =>
                `<meta ${key.startsWith('og:') ? 'property' : 'name'}="${key}" content="${escape(value)}">`),
        ].join('\n    ')
    }

    return {
        name: 'megabyte-seo',
        enforce: 'post',
        configResolved(config) {
            base = new URL(config.base, origin).href
            const asset = (file: string, fallback: string) => existsSync(resolve(config.publicDir, file))
                ? new URL(file, base).href : fallback
            og = asset('social/og.png', new URL('web-app-manifest-512x512.png', base).href)
            twitter = asset('social/twitter.png', og)
        },
        transformIndexHtml(html, ctx) {
            if (!ctx.filename.endsWith('index.html')) return html
            const path = (ctx.originalUrl || '').split('?')[0].replace(/^\/+|\/+$/g, '')
            return html.replace('<title>Мегабайт Медиа</title>', () => head(Object.hasOwn(sections, path) ? path : ''))
        },
        writeBundle(options) {
            if (!options.dir) return
            const html = readFileSync(resolve(options.dir, 'index.html'), 'utf8')
            if (!html.includes(head(''))) throw new Error('Missing default metadata')
            for (const path of Object.keys(sections).filter(Boolean)) {
                const dir = resolve(options.dir, path)
                mkdirSync(dir, {recursive: true})
                writeFileSync(resolve(dir, 'index.html'), html.replace(head(''), () => head(path)))
            }
        },
    }
}
