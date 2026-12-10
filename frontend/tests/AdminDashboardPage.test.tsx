import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminDashboardPage } from '../src/pages/AdminDashboardPage'
import { ToastProvider } from '../src/context/ToastContext'
import * as api from '../src/services/api'

vi.mock('../src/services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/services/api')>()
  return {
    ...actual,
    fetchEvents: vi.fn(),
    fetchAdminStats: vi.fn(),
    createEvent: vi.fn(),
    addEventSeats: vi.fn(),
    deleteEvent: vi.fn(),
  }
})

describe('AdminDashboardPage', () => {
  const futureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString()

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.fetchAdminStats).mockResolvedValue({
      total_events: 1,
      upcoming_events: 1,
      total_bookings: 4,
      confirmed_bookings: 3,
      cancelled_bookings: 1,
      tickets_sold: 8,
      total_seats_available: 92,
      cancellation_rate: 25.0,
      total_revenue: '8000.00',
    })
    vi.mocked(api.fetchEvents).mockResolvedValue([
      {
        id: 'evt-admin-1',
        event_code: 'ESP-SUM-01',
        name: 'Tech Summit',
        description: 'Annual conference',
        venue: 'Bengaluru',
        category: 'conference',
        date_time: futureDate,
        ticket_price: '1000.00',
        seats_available: 92,
        total_seats: 100,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ])
  })

  it('displays admin stats and allows adding seats to an event', async () => {
    const user = userEvent.setup()
    vi.mocked(api.addEventSeats).mockResolvedValue({
      id: 'evt-admin-1',
      event_code: 'ESP-SUM-01',
      name: 'Tech Summit',
      description: 'Annual conference',
      venue: 'Bengaluru',
      category: 'conference',
      date_time: futureDate,
      ticket_price: '1000.00',
      seats_available: 142,
      total_seats: 150,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })

    render(
      <ToastProvider>
        <AdminDashboardPage />
      </ToastProvider>,
    )

    expect(await screen.findByText('Tech Summit')).toBeInTheDocument()
    expect(screen.getByText('25%')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /add seats/i }))
    const seatInput = await screen.findByLabelText(/seats to add/i)
    await user.clear(seatInput)
    await user.type(seatInput, '50')
    await user.click(screen.getByRole('button', { name: /save seats/i }))

    await waitFor(() => {
      expect(api.addEventSeats).toHaveBeenCalledWith('evt-admin-1', 50)
    })
  })
})
