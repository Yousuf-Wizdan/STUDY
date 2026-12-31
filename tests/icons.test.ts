import { readFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'
import { Data } from 'resedit'
import { expect, it } from 'vitest'

it('ships the Studyline SVG as Windows bitmaps with a 256 px PNG', () => {
  const source = readFileSync('resources/icon.svg')
  const { icons } = Data.IconFile.from(readFileSync('resources/icon.ico'))
  expect(icons.map(({ data }) => data.width)).toEqual([16, 20, 24, 32, 40, 48, 64, 96, 128, 256])
  for (const { data } of icons) {
    const size = data.width!
    expect(data.height).toBe(size)
    const image = new Resvg(source, {
      fitTo: { mode: 'width', value: size },
      font: { loadSystemFonts: false }
    }).render()
    if (size === 256) {
      if (!data.isRaw()) throw new Error('Expected a 256 px PNG')
      expect(Buffer.from(data.bin)).toEqual(image.asPng())
      expect(readFileSync('resources/icon.png')).toEqual(image.asPng())
      continue
    }
    if (!data.isIcon()) throw new Error(`Expected a Windows bitmap at ${size} px`)
    expect(data.bitmapInfo).toMatchObject({ width: size, height: size * 2, planes: 1, bitCount: 32, compression: 0 })
    const pixels = Buffer.from(data.pixels)
    const mask = Buffer.from(data.masks)
    // Decode the bottom-up bitmap back into resvg's premultiplied RGBA.
    const decoded = Buffer.alloc(pixels.length)
    for (let i = 0; i < pixels.length; i += 4) {
      const row = Math.floor(i / 4 / size)
      const x = i / 4 % size
      const offset = ((size - 1 - row) * size + x) * 4
      const alpha = pixels[i + 3]
      for (let c = 0; c < 3; c++) decoded[offset + c] = Math.round(pixels[i + 2 - c] * alpha / 255)
      decoded[offset + 3] = alpha
      const maskByte = mask[row * (mask.length / size) + (x >> 3)]
      if (Boolean(maskByte & (128 >> (x % 8))) !== (alpha === 0)) throw new Error('Invalid transparency mask')
    }
    expect(decoded.equals(image.pixels), `Stale ${size} px icon. Run npm run icons.`).toBe(true)
  }
})
