import type {
  AdminStats,
  AuthResponse,
  BookingItem,
  EventItem,
  EventPayload,
  EventSearchFilters,
  User,
} from '../types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
const TOKEN_STORAGE_KEY = 'eventsphere_token'

export class ApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY)
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken()
  const headers = new Headers(options.headers)

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  const contentType = response.headers.get('content-type') || ''
  const isJson = contentType.includes('application/json')
  const data = isJson ? await response.json() : null

  if (!response.ok) {
    let message = 'An unexpected error occurred.'
    if (data && typeof data.detail === 'string') {
      message = data.detail
    } else if (data && Array.isArray(data.detail) && data.detail[0]?.msg) {
      message = data.detail[0].msg
    }
    throw new ApiError(message, response.status, data?.code)
  }

  return data as T
}

export async function registerUser(
  full_name: string,
  email: string,
  password: string,
): Promise<AuthResponse> {
  return request<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ full_name, email, password }),
  })
}

export async function loginUser(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export async function fetchCurrentUser(): Promise<User> {
  return request<User>('/api/auth/me')
}

export async function fetchEvents(includePast = false): Promise<EventItem[]> {
  const query = includePast ? '?include_past=true' : ''
  return request<EventItem[]>(`/api/events${query}`)
}

export async function searchEvents(filters: EventSearchFilters): Promise<EventItem[]> {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '' && value !== null) {
      params.set(key, String(value))
    }
  })
  const query = params.toString()
  return request<EventItem[]>(`/api/events/search${query ? `?${query}` : ''}`)
}

export async function createEvent(payload: EventPayload): Promise<EventItem> {
  return request<EventItem>('/api/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateEvent(
  eventId: string,
  payload: Partial<EventPayload>,
): Promise<EventItem> {
  return request<EventItem>(`/api/events/${eventId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function deleteEvent(eventId: string): Promise<{ message: string }> {
  return request<{ message: string }>(`/api/events/${eventId}`, {
    method: 'DELETE',
  })
}

export async function bookTickets(eventId: string, tickets: number): Promise<BookingItem> {
  return request<BookingItem>(`/api/events/${eventId}/book`, {
    method: 'POST',
    body: JSON.stringify({ tickets }),
  })
}

export async function addEventSeats(eventId: string, seats: number): Promise<EventItem> {
  return request<EventItem>(`/api/events/${eventId}/add-seats`, {
    method: 'POST',
    body: JSON.stringify({ seats }),
  })
}

export async function fetchMyBookings(): Promise<BookingItem[]> {
  return request<BookingItem[]>('/api/bookings/me')
}

export async function cancelBooking(bookingId: string): Promise<BookingItem> {
  return request<BookingItem>(`/api/bookings/${bookingId}/cancel`, {
    method: 'POST',
  })
}

export async function fetchAdminStats(): Promise<AdminStats> {
  return request<AdminStats>('/api/admin/stats')
}
