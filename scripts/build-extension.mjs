import { build } from 'esbuild'
import { copyFile, mkdir, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'

const outdir = resolve('dist/extension')
const manifest = JSON.parse(await readFile('extension/manifest.json', 'utf8'))
const id = createHash('sha256').update(Buffer.from(manifest.key, 'base64')).digest('hex')
  .slice(0, 32).replace(/./g, char => String.fromCharCode(97 + parseInt(char, 16)))
if (!(await readFile('extension/core/contract.ts', 'utf8')).includes('chrome-extension://' + id)) throw Error('Companion ID mismatch')
await mkdir(outdir, { recursive: true })
const entries = {
  worker: 'extension/core/worker.ts',
  popup: 'extension/core/popup.ts',
  content: 'extension/core/content.ts',
  intervention: 'extension/intervention/boot.ts'
}
await build({
  entryPoints: entries,
  outdir,
  platform: 'browser',
  bundle: true,
  minify: true,
  target: 'chrome130',
  format: 'iife',
  loader: { '.woff2': 'dataurl', '.svg': 'dataurl' }
})
for (const source of ['extension/manifest.json', 'extension/core/popup.html', 'extension/core/popup.css',
  'extension/intervention/intervention.html', 'resources/icon.png', 'src/renderer/art/nunito.woff2',
  'src/renderer/art/cat-studying.svg', 'docs/designs/assets/nunito-OFL.txt']) {
  await copyFile(source, resolve(outdir, source.split('/').at(-1)))
}
