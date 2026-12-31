import { readFile, writeFile } from 'node:fs/promises'
import { Resvg } from '@resvg/resvg-js'
import { Data } from 'resedit'

const source = await readFile('resources/icon.svg')
const ico = new Data.IconFile()
for (const size of [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]) {
  const png = new Resvg(source, {
    fitTo: { mode: 'width', value: size },
    font: { loadSystemFonts: false }
  }).render().asPng()
  ico.icons.push({ data: new Data.RawIconItem(png, size, size, 32) })
  if (size === 256) await writeFile('resources/icon.png', png)
}
await writeFile('resources/icon.ico', Buffer.from(ico.generate()))
