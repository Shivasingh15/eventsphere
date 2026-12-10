import { useCallback, useEffect, useState } from 'react'
import {
  BarChart3,
  Calendar,
  Edit3,
  IndianRupee,
  Plus,
  PlusCircle,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react'
import { AddSeatsModal } from '../components/AddSeatsModal'
import { AdminEventModal } from '../components/AdminEventModal'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useToast } from '../context/ToastContext'
import {
  addEventSeats,
  ApiError,
  createEvent,
  deleteEvent,
  fetchAdminStats,
  fetchEvents,
  updateEvent,
} from '../services/api'
import type { AdminStats, EventItem, EventPayload } from '../types'
import { formatCurrency, formatDateTime, isEventPast } from '../utils/format'

export function AdminDashboardPage() {
  const { showToast } = useToast()

  const [events, setEvents] = useState<EventItem[]>([])
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)

  const [eventModalOpen, setEventModalOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null)
  const [formSubmitting, setFormSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null)
  const [addingSeats, setAddingSeats] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    try {
      const [eventsData, statsData] = await Promise.all([
        fetchEvents(true),
        fetchAdminStats(),
      ])
      setEvents(eventsData)
      setStats(statsData)
    } catch {
      showToast('Failed to load admin dashboard.', 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    void loadDashboard()
  }, [loadDashboard])

  const handleSaveEvent = async (payload: EventPayload) => {
    setFormError(null)
    setFormSubmitting(true)
    try {
      if (editingEvent) {
        await updateEvent(editingEvent.id, payload)
        showToast(`Updated "${payload.name}" successfully.`, 'success')
      } else {
        await createEvent(payload)
        showToast(`Created "${payload.name}" successfully.`, 'success')
      }
      setEventModalOpen(false)
      setEditingEvent(null)
      await loadDashboard()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to save event.'
      setFormError(msg)
    } finally {
      setFormSubmitting(false)
    }
  }

  const handleAddSeats = async (seats: number) => {
    if (!seatsTarget) return
    setAddingSeats(true)
    try {
      const updated = await addEventSeats(seatsTarget.id, seats)
      showToast(`Added ${seats} seat(s) to "${updated.name}".`, 'success')
      setSeatsTarget(null)
      await loadDashboard()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to add seats.'
      showToast(msg, 'error')
    } finally {
      setAddingSeats(false)
    }
  }

  const handleDeleteEvent = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteEvent(deleteTarget.id)
      showToast(`Deleted "${deleteTarget.name}".`, 'success')
      setDeleteTarget(null)
      await loadDashboard()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to delete event.'
      showToast(msg, 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#0F172A]">
            Admin Console
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage event inventory, adjust seat capacity, and monitor real-time booking revenue.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingEvent(null)
            setFormError(null)
            setEventModalOpen(true)
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          Create Event
        </button>
      </div>

      {stats && (
        <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Total Events
              </p>
              <Calendar className="h-5 w-5 text-[#6366F1]" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-[#0F172A]">{stats.total_events}</p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.upcoming_events} upcoming active
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Tickets Sold
              </p>
              <Ticket className="h-5 w-5 text-[#10B981]" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-[#0F172A]">{stats.tickets_sold}</p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.confirmed_bookings} confirmed bookings
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Confirmed Revenue
              </p>
              <IndianRupee className="h-5 w-5 text-[#8B5CF6]" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-[#0F172A]">
              {formatCurrency(stats.total_revenue)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.total_seats_available} open seats left
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Cancellation Rate
              </p>
              <BarChart3 className="h-5 w-5 text-amber-500" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-[#0F172A]">
              {stats.cancellation_rate}%
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.cancelled_bookings} cancelled of {stats.total_bookings}
            </p>
          </div>
        </section>
      )}

      <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#6366F1]" />
            <h2 className="text-lg font-bold text-[#0F172A]">Event Inventory</h2>
          </div>
          <span className="text-xs font-medium text-slate-500">{events.length} total event(s)</span>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading event inventory...</div>
        ) : events.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No events created yet. Click &quot;Create Event&quot; to publish your first event.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Event</th>
                  <th className="px-4 py-3.5">Schedule & Venue</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Price</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Seats</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Status</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((event) => {
                  const past = isEventPast(event.date_time)
                  const soldOut = event.seats_available <= 0

                  return (
                    <tr key={event.id} className="hover:bg-slate-50/80">
                      <td className="min-w-[200px] px-4 py-4">
                        <p className="font-mono text-xs font-semibold text-[#6366F1]">
                          {event.event_code}
                        </p>
                        <p className="font-bold text-[#0F172A]">{event.name}</p>
                        <span className="mt-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-600">
                          {event.category}
                        </span>
                      </td>
                      <td className="min-w-[170px] px-4 py-4 text-slate-600">
                        <p className="whitespace-nowrap font-medium text-[#0F172A]">
                          {formatDateTime(event.date_time)}
                        </p>
                        <p className="text-xs text-slate-500">{event.venue}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 font-bold text-[#0F172A]">
                        {formatCurrency(event.ticket_price)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <p className="font-semibold text-[#0F172A]">
                          {event.seats_available} / {event.total_seats}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <span
                          className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
                            past
                              ? 'bg-slate-100 text-slate-600'
                              : soldOut
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {past ? 'Past' : soldOut ? 'Sold Out' : 'Upcoming'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <div className="flex flex-nowrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSeatsTarget(event)}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            <PlusCircle className="h-3.5 w-3.5 shrink-0" />
                            Add Seats
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEvent(event)
                              setFormError(null)
                              setEventModalOpen(true)
                            }}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Edit3 className="h-3.5 w-3.5 shrink-0" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(event)}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5 shrink-0" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <AdminEventModal
        isOpen={eventModalOpen}
        editingEvent={editingEvent}
        isSubmitting={formSubmitting}
        error={formError}
        onClose={() => {
          setEventModalOpen(false)
          setEditingEvent(null)
        }}
        onSubmit={(payload) => void handleSaveEvent(payload)}
      />

      <AddSeatsModal
        event={seatsTarget}
        isSubmitting={addingSeats}
        onClose={() => setSeatsTarget(null)}
        onSubmit={(seats) => void handleAddSeats(seats)}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete event permanently?"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}" (${deleteTarget.event_code})? Events with active confirmed bookings cannot be deleted.`
            : ''
        }
        confirmLabel="Delete Event"
        isSubmitting={deleting}
        onConfirm={() => void handleDeleteEvent()}
        onCancel={() => setDeleteTarget(null)}
      />
    </main>
  )
}
