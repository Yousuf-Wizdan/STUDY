import { readFile, writeFile } from 'node:fs/promises'
import { Resvg } from '@resvg/resvg-js'
import { Data } from 'resedit'

// Windows shell sizes use a 32-bit DIB with a DWORD-aligned transparency mask.
function bitmapIcon({ width: size, pixels }) {
  const maskStride = Math.ceil(size / 32) * 4
  const maskStart = 40 + pixels.length
  const dib = Buffer.alloc(maskStart + maskStride * size)
  dib.writeUInt32LE(40, 0) // BITMAPINFOHEADER
  dib.writeUInt32LE(size, 4)
  dib.writeUInt32LE(size * 2, 8) // color image and AND mask
  dib.writeUInt16LE(1, 12)
  dib.writeUInt16LE(32, 14)

  // resvg supplies premultiplied RGBA. DIB rows are bottom-up, straight BGRA.
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const src = ((size - 1 - y) * size + x) * 4
      const dst = 40 + (y * size + x) * 4
      const alpha = pixels[src + 3]
      if (!alpha) {
        dib[maskStart + y * maskStride + (x >> 3)] |= 128 >> (x % 8)
        continue
      }
      for (let c = 0; c < 3; c++) dib[dst + c] = Math.round(pixels[src + 2 - c] * 255 / alpha)
      dib[dst + 3] = alpha
    }
  }
  return Data.IconItem.from(size, size, dib)
}

const source = await readFile('resources/icon.svg')
const ico = new Data.IconFile()
for (const size of [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]) {
  const image = new Resvg(source, {
    fitTo: { mode: 'width', value: size },
    font: { loadSystemFonts: false }
  }).render()
  if (size === 256) {
    const png = image.asPng()
    ico.icons.push({ data: new Data.RawIconItem(png, size, size, 32) })
    await writeFile('resources/icon.png', png)
  } else {
    ico.icons.push({ data: bitmapIcon(image) })
  }
}
await writeFile('resources/icon.ico', Buffer.from(ico.generate()))
