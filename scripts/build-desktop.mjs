import { build } from 'esbuild'
await build({entryPoints:['src/main/main.ts','src/preload/preload.ts'],outbase:'src',outdir:'dist/bundle',outExtension:{'.js':'.cjs'},platform:'node',target:'node22',format:'cjs',bundle:true,external:['electron']})
import { mkdir, copyFile } from 'node:fs/promises'
await mkdir('dist/desktop',{recursive:true})
await Promise.all([copyFile('dist/bundle/main/main.cjs','dist/desktop/main.cjs'),copyFile('dist/bundle/preload/preload.cjs','dist/desktop/preload.cjs')])
await copyFile('resources/icon.png','dist/desktop/icon.png')
await copyFile('resources/icon.ico','dist/desktop/icon.ico')
