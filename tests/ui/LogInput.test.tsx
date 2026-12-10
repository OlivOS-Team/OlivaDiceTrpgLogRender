import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LARGE_LOG_THRESHOLD, LogInput } from '../../src/ui/components/LogInput'

describe('LogInput', () => {
  it('collapses large logs and expands for editing', () => {
    const value = 'x'.repeat(LARGE_LOG_THRESHOLD + 1)
    render(<LogInput value={value} onChange={() => undefined} />)

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '编辑原始日志' }))

    expect(screen.getByRole('textbox')).toBeInTheDocument()
  })
})
