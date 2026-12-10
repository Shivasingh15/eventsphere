import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SearchFilterBar } from '../src/components/SearchFilterBar'

describe('SearchFilterBar', () => {
  it('invokes onChange for search input, category filter, and reset', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const onReset = vi.fn()

    render(
      <SearchFilterBar
        filters={{ q: '', category: '', sort_by: 'date_asc' }}
        onChange={onChange}
        onReset={onReset}
      />,
    )

    await user.type(screen.getByLabelText(/search events/i), 'rock')
    expect(onChange).toHaveBeenCalled()

    await user.selectOptions(screen.getByLabelText(/filter by category/i), 'concert')
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ category: 'concert' }))

    await user.click(screen.getByRole('button', { name: /reset/i }))
    expect(onReset).toHaveBeenCalled()
  })
})
