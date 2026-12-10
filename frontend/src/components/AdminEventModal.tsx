import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import type { EventItem, EventPayload } from '../types'
import { toLocalDateTimeInputValue } from '../utils/format'

interface AdminEventModalProps {
  isOpen: boolean
  editingEvent: EventItem | null
  isSubmitting: boolean
  error: string | null
  onClose: () => void
  onSubmit: (payload: EventPayload) => void
}

export function AdminEventModal({
  isOpen,
  editingEvent,
  isSubmitting,
  error,
  onClose,
  onSubmit,
}: AdminEventModalProps) {
  const [eventCode, setEventCode] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [venue, setVenue] = useState('')
  const [category, setCategory] = useState('conference')
  const [dateTime, setDateTime] = useState(toLocalDateTimeInputValue())
  const [ticketPrice, setTicketPrice] = useState('999.00')
  const [seatsAvailable, setSeatsAvailable] = useState(100)

  useEffect(() => {
    if (editingEvent) {
      setEventCode(editingEvent.event_code)
      setName(editingEvent.name)
      setDescription(editingEvent.description)
      setVenue(editingEvent.venue)
      setCategory(editingEvent.category)
      setDateTime(toLocalDateTimeInputValue(editingEvent.date_time))
      setTicketPrice(String(editingEvent.ticket_price))
      setSeatsAvailable(editingEvent.seats_available)
    } else {
      setEventCode('')
      setName('')
      setDescription('')
      setVenue('')
      setCategory('conference')
      setDateTime(toLocalDateTimeInputValue())
      setTicketPrice('999.00')
      setSeatsAvailable(100)
    }
  }, [editingEvent, isOpen])

  if (!isOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      event_code: eventCode.trim().toUpperCase(),
      name: name.trim(),
      description: description.trim(),
      venue: venue.trim(),
      category: category.trim().toLowerCase(),
      date_time: new Date(dateTime).toISOString(),
      ticket_price: Number.parseFloat(ticketPrice || '0').toFixed(2),
      seats_available: Number(seatsAvailable),
    })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-[#0F172A] px-6 py-4 text-white">
          <h2 className="text-lg font-bold">
            {editingEvent ? 'Update Event' : 'Create New Event'}
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="evt-code" className="block text-xs font-semibold text-slate-600">
                Event Code
              </label>
              <input
                id="evt-code"
                required
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                placeholder="ESP-CONF-2027"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm uppercase outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label htmlFor="evt-category" className="block text-xs font-semibold text-slate-600">
                Category
              </label>
              <select
                id="evt-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
              >
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="evt-name" className="block text-xs font-semibold text-slate-600">
              Event Name
            </label>
            <input
              id="evt-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="DevCraft India Summit"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
            />
          </div>

          <div>
            <label htmlFor="evt-venue" className="block text-xs font-semibold text-slate-600">
              Venue
            </label>
            <input
              id="evt-venue"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Convention Center, Pune"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
            />
          </div>

          <div>
            <label htmlFor="evt-desc" className="block text-xs font-semibold text-slate-600">
              Description
            </label>
            <textarea
              id="evt-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe highlights, speakers, or seating info..."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="evt-dt" className="block text-xs font-semibold text-slate-600">
                Date & Time
              </label>
              <input
                id="evt-dt"
                type="datetime-local"
                required
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#6366F1]"
              />
            </div>
            <div>
              <label htmlFor="evt-price" className="block text-xs font-semibold text-slate-600">
                Ticket Price (₹)
              </label>
              <input
                id="evt-price"
                type="number"
                min="0"
                step="0.01"
                required
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#6366F1]"
              />
            </div>
            <div>
              <label htmlFor="evt-seats" className="block text-xs font-semibold text-slate-600">
                Available Seats
              </label>
              <input
                id="evt-seats"
                type="number"
                min="0"
                step="1"
                required
                value={seatsAvailable}
                onChange={(e) => setSeatsAvailable(Number.parseInt(e.target.value || '0', 10))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#6366F1]"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:brightness-110 disabled:opacity-60"
            >
              {isSubmitting ? 'Saving...' : editingEvent ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
