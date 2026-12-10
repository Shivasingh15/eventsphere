import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { EventCard } from '../src/components/EventCard'
import type { EventItem } from '../src/types'

const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 'evt-1',
  event_code: 'ESP-CONC-01',
  name: 'Aurora Live Concert',
  description: 'Open air orchestral experience',
  venue: 'Jio World Garden, Mumbai',
  category: 'concert',
  date_time: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  ticket_price: '1500.00',
  seats_available: 40,
  total_seats: 100,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...overrides,
})

describe('EventCard', () => {
  it('renders event metadata and triggers onBook for available upcoming event', async () => {
    const user = userEvent.setup()
    const onBook = vi.fn()
    const event = makeEvent()

    render(<EventCard event={event} onBook={onBook} />)

    expect(screen.getByText('Aurora Live Concert')).toBeInTheDocument()
    expect(screen.getByText('ESP-CONC-01')).toBeInTheDocument()
    expect(screen.getByText(/Jio World Garden/i)).toBeInTheDocument()
    expect(screen.getByText(/40 \/ 100 seats/i)).toBeInTheDocument()

    const bookButton = screen.getByRole('button', { name: /book/i })
    expect(bookButton).toBeEnabled()
    await user.click(bookButton)
    expect(onBook).toHaveBeenCalledWith(event)
  })

  it('disables the Book button when event is sold out', () => {
    render(<EventCard event={makeEvent({ seats_available: 0 })} onBook={vi.fn()} />)

    const button = screen.getByRole('button', { name: /sold out/i })
    expect(button).toBeDisabled()
  })

  it('disables the Book button when event has already started', () => {
    const pastDate = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
    render(<EventCard event={makeEvent({ date_time: pastDate })} onBook={vi.fn()} />)

    const button = screen.getByRole('button', { name: /started/i })
    expect(button).toBeDisabled()
  })
})
