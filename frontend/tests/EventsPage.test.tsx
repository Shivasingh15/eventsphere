import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthContext } from '../src/context/AuthContext'
import { ToastProvider } from '../src/context/ToastContext'
import { EventsPage } from '../src/pages/EventsPage'
import * as api from '../src/services/api'

vi.mock('../src/services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/services/api')>()
  return {
    ...actual,
    fetchEvents: vi.fn(),
    searchEvents: vi.fn(),
  }
})

describe('EventsPage', () => {
  const futureDate = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const renderEventsPage = () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthContext.Provider
            value={{
              user: {
                id: 'usr-1',
                full_name: 'Alex Rivera',
                email: 'alex@eventsphere.io',
                role: 'customer',
                created_at: new Date().toISOString(),
              },
              token: 'mock-token',
              isLoading: false,
              login: vi.fn(),
              register: vi.fn(),
              logout: vi.fn(),
            }}
          >
            <EventsPage />
          </AuthContext.Provider>
        </ToastProvider>
      </MemoryRouter>,
    )
  }

  it('loads upcoming events and shows empty state when search returns no results', async () => {
    const user = userEvent.setup()
    vi.mocked(api.fetchEvents).mockResolvedValue([
      {
        id: 'evt-1',
        event_code: 'ESP-CONF-2027',
        name: 'DevCraft India Summit',
        description: 'Craftsmanship summit',
        venue: 'Pune',
        category: 'conference',
        date_time: futureDate,
        ticket_price: '2499.00',
        seats_available: 120,
        total_seats: 200,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ])
    vi.mocked(api.searchEvents).mockResolvedValue([])

    renderEventsPage()

    expect(await screen.findByText('DevCraft India Summit')).toBeInTheDocument()

    await user.type(screen.getByLabelText(/search events/i), 'nonexistent')

    await waitFor(() => {
      expect(api.searchEvents).toHaveBeenCalled()
    })
    expect(await screen.findByText(/no matching events found/i)).toBeInTheDocument()
  })
})
