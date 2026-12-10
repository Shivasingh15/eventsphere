import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { BookingModal } from '../src/components/BookingModal'
import { ToastProvider } from '../src/context/ToastContext'
import * as api from '../src/services/api'

vi.mock('../src/services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/services/api')>()
  return {
    ...actual,
    bookTickets: vi.fn(),
  }
})

describe('BookingModal', () => {
  const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString()

  it('updates total price with ticket stepper and shows confirmation reference after booking', async () => {
    const user = userEvent.setup()
    const onBooked = vi.fn()
    vi.mocked(api.bookTickets).mockResolvedValue({
      id: 'bk-100',
      booking_reference: 'ESP-PASS1234',
      user_id: 'usr-1',
      event_id: 'evt-1',
      tickets: 2,
      unit_price: '1200.00',
      total_price: '2400.00',
      status: 'confirmed',
      booked_at: new Date().toISOString(),
      cancelled_at: null,
      event: {
        id: 'evt-1',
        event_code: 'ESP-CONF-01',
        name: 'Craft Conf',
        venue: 'Pune Hall',
        category: 'conference',
        date_time: futureDate,
        ticket_price: '1200.00',
      },
    })

    render(
      <MemoryRouter>
        <ToastProvider>
          <BookingModal
            event={{
              id: 'evt-1',
              event_code: 'ESP-CONF-01',
              name: 'Craft Conf',
              description: 'Conference',
              venue: 'Pune Hall',
              category: 'conference',
              date_time: futureDate,
              ticket_price: '1200.00',
              seats_available: 5,
              total_seats: 50,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            }}
            onClose={vi.fn()}
            onBooked={onBooked}
          />
        </ToastProvider>
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: /increase tickets/i }))
    expect(screen.getByText(/2,400\.00/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /confirm booking/i }))

    await waitFor(() => {
      expect(api.bookTickets).toHaveBeenCalledWith('evt-1', 2)
    })
    expect(await screen.findByText(/Reference:\s*ESP-PASS1234/)).toBeInTheDocument()
    expect(onBooked).toHaveBeenCalled()
  })
})
