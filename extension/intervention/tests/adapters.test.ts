import { describe, expect, it, vi } from 'vitest'
import { createLaterList, createReturnAdapter } from '../adapters'

const block = { tabId: 1, url: 'https://kick.com/channel' }
const lecture = 'https://www.youtube.com/watch?v=12345678901'
const pdf = 'https://study.example/notes.pdf'
function setup(url: string | null = lecture) {
  const ports = {
    resource: () => url ? { url, tabId: 3 } : null,
    approved: vi.fn(() => true),
    focusStudyline: vi.fn(async () => {}),
    windows: { update: vi.fn(async () => {}) },
    tabs: {
      query: vi.fn(async () => [
        { id: 1, windowId: 2, url: lecture },
        { id: 2, windowId: 2, url: lecture },
        { id: 3, windowId: 5, url: 'https://youtu.be/12345678901?t=123' }
      ]),
      update: vi.fn(async () => ({windowId: 5})),
      create: vi.fn(async () => ({windowId: 2}))
    }
  }
  return { ports, run: createReturnAdapter(block, ports) }
}

describe('Return to study', () => {
  it('activates the designated tab without changing its URL and focuses its window', async () => {
    const { ports, run } = setup()
    await Promise.all([run(), run()])
    expect(ports.tabs.update).toHaveBeenCalledExactlyOnceWith(3, { active: true })
    expect(ports.windows.update).toHaveBeenCalledWith(5, { focused: true })
    expect(ports.tabs.create).not.toHaveBeenCalled()
  })
  it('opens a missing PDF once and stops if the tab redirects away', async () => {
    const { ports, run } = setup(pdf)
    await run()
    await run()
    expect(ports.tabs.create).toHaveBeenCalledExactlyOnceWith({url: pdf, active: true})
    expect(ports.focusStudyline).toHaveBeenCalledOnce()
  })
  it.each([null, block.url + '#fragment', 'javascript:alert(1)', 'http://example.com', 'https://a:b@example.com'])(
    'falls back for %s', async url => {
      const { ports, run } = setup(url)
      await run()
      expect(ports.tabs.query).not.toHaveBeenCalled()
      expect(ports.focusStudyline).toHaveBeenCalledOnce()
    })
  it('respects revoked approval and handles a closed tab', async () => {
    const { ports, run } = setup()
    ports.approved.mockReturnValueOnce(false)
    await run()
    expect(ports.tabs.query).not.toHaveBeenCalled()
    ports.tabs.update.mockRejectedValueOnce(Error('closed'))
    await run()
    expect(ports.focusStudyline).toHaveBeenCalledTimes(2)
  })
  it('deduplicates destinations, drops secrets and forgets the list', async () => {
    const list = createLaterList()
    await list.save(block.url + '?secret=1')
    await list.save(block.url + '#private')
    await list.save(lecture + '&token=abc')
    await list.save('https://youtu.be/12345678901?t=15')
    await expect(list.save('javascript:void(0)')).rejects.toThrow()
    expect(list.list()).toEqual([block.url, lecture])
    list.clear()
    expect(list.list()).toEqual([])
  })
})
