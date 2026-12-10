import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MyBookingsPage } from '../src/pages/MyBookingsPage'
import { ToastProvider } from '../src/context/ToastContext'
import * as api from '../src/services/api'

vi.mock('../src/services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/services/api')>()
  return {
    ...actual,
    fetchMyBookings: vi.fn(),
    cancelBooking: vi.fn(),
  }
})

describe('MyBookingsPage', () => {
  const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('lists bookings and cancels a confirmed upcoming booking after confirmation', async () => {
    const user = userEvent.setup()
    vi.mocked(api.fetchMyBookings).mockResolvedValue([
      {
        id: 'bk-1',
        booking_reference: 'ESP-1234ABCD',
        user_id: 'usr-1',
        event_id: 'evt-1',
        tickets: 2,
        unit_price: '1000.00',
        total_price: '2000.00',
        status: 'confirmed',
        booked_at: new Date().toISOString(),
        cancelled_at: null,
        event: {
          id: 'evt-1',
          event_code: 'ESP-CONF-01',
          name: 'DevCraft Summit',
          venue: 'Pune Convention',
          category: 'conference',
          date_time: futureDate,
          ticket_price: '1000.00',
        },
      },
      {
        id: 'bk-2',
        booking_reference: 'ESP-9999ZZZZ',
        user_id: 'usr-1',
        event_id: 'evt-2',
        tickets: 1,
        unit_price: '500.00',
        total_price: '500.00',
        status: 'cancelled',
        booked_at: new Date().toISOString(),
        cancelled_at: new Date().toISOString(),
        event: {
          id: 'evt-2',
          event_code: 'ESP-THTR-02',
          name: 'Cancelled Play',
          venue: 'Prithvi Theatre',
          category: 'theatre',
          date_time: futureDate,
          ticket_price: '500.00',
        },
      },
    ])
    vi.mocked(api.cancelBooking).mockResolvedValue({
      id: 'bk-1',
      booking_reference: 'ESP-1234ABCD',
      user_id: 'usr-1',
      event_id: 'evt-1',
      tickets: 2,
      unit_price: '1000.00',
      total_price: '2000.00',
      status: 'cancelled',
      booked_at: new Date().toISOString(),
      cancelled_at: new Date().toISOString(),
      event: {
        id: 'evt-1',
        event_code: 'ESP-CONF-01',
        name: 'DevCraft Summit',
        venue: 'Pune Convention',
        category: 'conference',
        date_time: futureDate,
        ticket_price: '1000.00',
      },
    })

    render(
      <ToastProvider>
        <MyBookingsPage />
      </ToastProvider>,
    )

    expect(await screen.findByText('DevCraft Summit')).toBeInTheDocument()
    expect(screen.getByText('ESP-1234ABCD')).toBeInTheDocument()

    // Only 1 Cancel Booking button should exist (for the confirmed booking, not the cancelled one)
    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i })
    expect(cancelButtons).toHaveLength(1)

    await user.click(cancelButtons[0])
    const confirmBtn = await screen.findByRole('button', { name: /confirm cancellation/i })
    await user.click(confirmBtn)

    await waitFor(() => {
      expect(api.cancelBooking).toHaveBeenCalledWith('bk-1')
    })
  })
})
