import { useCallback, useEffect, useMemo, useState } from 'react'
import { CalendarX2, Sparkles, Ticket } from 'lucide-react'
import { BookingModal } from '../components/BookingModal'
import { EventCard } from '../components/EventCard'
import { SearchFilterBar } from '../components/SearchFilterBar'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { fetchEvents, searchEvents } from '../services/api'
import type { EventItem, EventSearchFilters } from '../types'

const INITIAL_FILTERS: EventSearchFilters = {
  q: '',
  venue: '',
  category: '',
  min_price: '',
  max_price: '',
  start_date: '',
  end_date: '',
  sort_by: 'date_asc',
}

export function EventsPage() {
  const { user } = useAuth()
  const { showToast } = useToast()

  const [events, setEvents] = useState<EventItem[]>([])
  const [filters, setFilters] = useState<EventSearchFilters>(INITIAL_FILTERS)
  const [loading, setLoading] = useState(true)
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null)

  const hasActiveFilters = useMemo(() => {
    return Boolean(
      filters.q ||
        filters.venue ||
        filters.category ||
        filters.min_price ||
        filters.max_price ||
        filters.start_date ||
        filters.end_date ||
        (filters.sort_by && filters.sort_by !== 'date_asc'),
    )
  }, [filters])

  const loadEvents = useCallback(async () => {
    setLoading(true)
    try {
      const data = hasActiveFilters ? await searchEvents(filters) : await fetchEvents()
      setEvents(data)
    } catch {
      showToast('Failed to load upcoming events.', 'error')
    } finally {
      setLoading(false)
    }
  }, [filters, hasActiveFilters, showToast])

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadEvents()
    }, 200)
    return () => clearTimeout(timer)
  }, [loadEvents])

  const totalSeatsLeft = useMemo(
    () => events.reduce((acc, ev) => acc + ev.seats_available, 0),
    [events],
  )

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <section className="relative overflow-hidden rounded-3xl bg-[#0F172A] p-7 text-white shadow-xl sm:p-10">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#6366F1]/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-64 w-64 rounded-full bg-[#8B5CF6]/25 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              Welcome back, {user?.full_name}
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Discover Upcoming Live Events
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-base">
              Search across concerts, tech conferences, sports, and theatre shows. Lock in your
              seats instantly with transparent pricing.
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <div className="rounded-2xl border border-slate-700/80 bg-slate-800/60 px-5 py-3.5 backdrop-blur-sm">
              <p className="text-xs font-medium text-slate-400">Upcoming Events</p>
              <p className="mt-0.5 text-2xl font-extrabold text-white">{events.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-700/80 bg-slate-800/60 px-5 py-3.5 backdrop-blur-sm">
              <p className="text-xs font-medium text-slate-400">Seats Available</p>
              <p className="mt-0.5 text-2xl font-extrabold text-[#10B981]">{totalSeatsLeft}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-6">
        <SearchFilterBar
          filters={filters}
          onChange={setFilters}
          onReset={() => setFilters(INITIAL_FILTERS)}
        />
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="h-28 rounded-xl bg-slate-200" />
              <div className="mt-5 h-5 w-3/4 rounded bg-slate-200" />
              <div className="mt-3 h-4 w-full rounded bg-slate-100" />
              <div className="mt-2 h-4 w-2/3 rounded bg-slate-100" />
              <div className="mt-10 h-10 rounded-xl bg-slate-200" />
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#6366F1]">
            <CalendarX2 className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#0F172A]">No matching events found</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Try clearing your search filters or expanding your price and date criteria.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => setFilters(INITIAL_FILTERS)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#6366F1] px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-600"
            >
              <Ticket className="h-4 w-4" />
              Show All Upcoming Events
            </button>
          )}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={setSelectedEvent} />
          ))}
        </div>
      )}

      <BookingModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onBooked={() => void loadEvents()}
      />
    </main>
  )
}
