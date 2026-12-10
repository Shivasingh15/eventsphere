export type UserRole = 'customer' | 'admin'

export interface User {
  id: string
  full_name: string
  email: string
  role: UserRole
  created_at: string
}

export interface AuthResponse {
  access_token: string
  token_type: string
  user: User
}

export interface EventItem {
  id: string
  event_code: string
  name: string
  description: string
  venue: string
  category: string
  date_time: string
  ticket_price: string | number
  seats_available: number
  total_seats: number
  created_at: string
  updated_at: string
}

export interface EventPayload {
  event_code: string
  name: string
  description: string
  venue: string
  category: string
  date_time: string
  ticket_price: string
  seats_available: number
}

export interface EventSearchFilters {
  q?: string
  venue?: string
  category?: string
  start_date?: string
  end_date?: string
  min_price?: string
  max_price?: string
  include_past?: boolean
  sort_by?: string
}

export interface BookingEventSummary {
  id: string
  event_code: string
  name: string
  venue: string
  category: string
  date_time: string
  ticket_price: string | number
}

export interface BookingItem {
  id: string
  booking_reference: string
  user_id: string
  event_id: string
  tickets: number
  unit_price: string | number
  total_price: string | number
  status: 'confirmed' | 'cancelled'
  booked_at: string
  cancelled_at: string | null
  event: BookingEventSummary
}

export interface AdminStats {
  total_events: number
  upcoming_events: number
  total_bookings: number
  confirmed_bookings: number
  cancelled_bookings: number
  tickets_sold: number
  total_seats_available: number
  cancellation_rate: number
  total_revenue: string | number
}
