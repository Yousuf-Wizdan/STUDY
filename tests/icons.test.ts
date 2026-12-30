import { readFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'
import { Data } from 'resedit'
import { expect, it } from 'vitest'

it('ships the Studyline SVG at tray, taskbar and launcher sizes', () => {
  const source = readFileSync('resources/icon.svg')
  const { icons } = Data.IconFile.from(readFileSync('resources/icon.ico'))
  expect(icons.map(({ data }) => data.width)).toEqual([16, 20, 24, 32, 40, 48, 64, 96, 128, 256])
  for (const { data } of icons) {
    if (!data.isRaw()) throw new Error('Expected PNG frames in the Windows icon')
    const size = data.width
    expect(data.height).toBe(size)
    const frame = Buffer.from(data.bin)
    const png = new Resvg(source, {
      fitTo: { mode: 'width', value: size },
      font: { loadSystemFonts: false }
    }).render().asPng()
    expect(frame.equals(png), `Stale ${size} px icon. Run npm run icons.`).toBe(true)
    if (size === 256) expect(frame).toEqual(readFileSync('resources/icon.png'))
  }
})
