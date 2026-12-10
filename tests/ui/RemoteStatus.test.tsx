import { act, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RemoteStatus } from '../../src/ui/components/RemoteStatus'

describe('RemoteStatus', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('updates the countdown locally every second', () => {
    const now = Math.floor(Date.now() / 1000)
    const { container } = render(
      <RemoteStatus liveTime={100} createTime={now} fileName="测试日志" />,
    )

    expect(container.textContent).toContain('[0天0小时1分钟40秒]')

    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(container.textContent).toContain('[0天0小时1分钟39秒]')
  })

  it('renders nothing when the log has no live time', () => {
    const { container } = render(<RemoteStatus liveTime={0} createTime={0} fileName="测试日志" />)

    expect(container.textContent).toBe('')
  })
})
