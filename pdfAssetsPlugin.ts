import {createRequire} from 'node:module'
import {dirname, join} from 'node:path'
import {readFileSync} from 'node:fs'
import type {Plugin} from 'vite'

const require = createRequire(import.meta.url)
const wasmDirectory = join(dirname(require.resolve('pdfjs-dist/package.json')), 'wasm')
const directory = 'pdfjs/wasm/'
const assets = [
  'openjpeg.wasm', 'openjpeg_nowasm_fallback.js', 'jbig2.wasm', 'qcms_bg.wasm',
  'LICENSE_OPENJPEG', 'LICENSE_JBIG2', 'LICENSE_QCMS',
  'LICENSE_PDFJS_OPENJPEG', 'LICENSE_PDFJS_JBIG2', 'LICENSE_PDFJS_QCMS',
] as const

/** PDF.js resolves these auxiliary resources by their exact names at runtime.
 * Serve/copy the installed package assets, including licenses, without shipping
 * a second checked-in decoder or depending on an external CDN. */
export function pdfAssetsPlugin(): Plugin {
  return {
    name: 'megabyte-pdfjs-assets',
    configureServer(server) {
      const prefix = server.config.base + directory
      server.middlewares.use((request,response,next) => {
        const path = new URL(request.url ?? '/', 'http://localhost').pathname
        if (!path.startsWith(prefix)) return next()
        const filename = assets.find(name => path === prefix + name)
        if (!filename) return next()
        response.setHeader('Content-Type', filename.endsWith('.wasm') ? 'application/wasm'
          : filename.endsWith('.js') ? 'text/javascript' : 'text/plain')
        response.end(readFileSync(join(wasmDirectory,filename)))
      })
    },
    generateBundle() {
      for (const filename of assets) this.emitFile({
        type: 'asset', fileName: directory + filename, source: readFileSync(join(wasmDirectory,filename)),
      })
    },
  }
}
