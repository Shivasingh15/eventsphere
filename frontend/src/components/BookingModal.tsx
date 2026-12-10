import { useEffect, useState } from 'react'
import { Calendar, CheckCircle2, MapPin, Minus, Plus, Ticket, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useNavigate } from 'react-router-dom'
import { ApiError, bookTickets } from '../services/api'
import { useToast } from '../context/ToastContext'
import type { BookingItem, EventItem } from '../types'
import { formatCurrency, formatDateTime } from '../utils/format'

interface BookingModalProps {
  event: EventItem | null
  onClose: () => void
  onBooked: () => void
}

export function BookingModal({ event, onClose, onBooked }: BookingModalProps) {
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [tickets, setTickets] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmed, setConfirmed] = useState<BookingItem | null>(null)

  useEffect(() => {
    setTickets(1)
    setError(null)
    setConfirmed(null)
  }, [event?.id])

  if (!event) return null

  const unitPrice = Number.parseFloat(String(event.ticket_price)) || 0
  const totalAmount = unitPrice * tickets

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const booking = await bookTickets(event.id, tickets)
      setConfirmed(booking)
      showToast(`Confirmed ${booking.tickets} ticket(s) — ${booking.booking_reference}`, 'success')
      onBooked()
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Unable to complete booking.'
      setError(message)
      showToast(message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-[#0F172A] px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Ticket className="h-5 w-5 text-[#6366F1]" />
            <h2 className="text-lg font-bold">
              {confirmed ? 'Booking Confirmed' : 'Reserve Your Tickets'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {confirmed ? (
          <div className="p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-[#10B981]">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h3 className="mt-3 text-xl font-bold text-[#0F172A]">{confirmed.event.name}</h3>
            <p className="mt-1 font-mono text-sm font-semibold text-[#6366F1]">
              Reference: {confirmed.booking_reference}
            </p>

            <div className="mx-auto mt-5 inline-flex flex-col items-center rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
              <QRCodeSVG
                value={JSON.stringify({
                  ref: confirmed.booking_reference,
                  event: confirmed.event.event_code,
                  tickets: confirmed.tickets,
                })}
                size={132}
                fgColor="#0F172A"
              />
              <span className="mt-2 text-xs font-medium text-slate-500">
                Scan digital pass at venue gate
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-left text-sm">
              <div>
                <p className="text-xs text-slate-500">Tickets</p>
                <p className="font-bold text-[#0F172A]">{confirmed.tickets}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total Paid</p>
                <p className="font-bold text-[#10B981]">
                  {formatCurrency(confirmed.total_price)}
                </p>
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Continue Browsing
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose()
                  navigate('/bookings')
                }}
                className="flex-1 rounded-xl bg-[#6366F1] py-2.5 text-sm font-semibold text-white hover:bg-indigo-600"
              >
                View My Bookings
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6">
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#6366F1]">
                  {event.event_code}
                </span>
                <span className="text-xs font-semibold text-emerald-700">
                  {event.seats_available} seats left
                </span>
              </div>
              <h3 className="mt-1 text-lg font-bold text-[#0F172A]">{event.name}</h3>
              <div className="mt-2 space-y-1 text-xs text-slate-600">
                <p className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#6366F1]" />
                  {formatDateTime(event.date_time)}
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#8B5CF6]" />
                  {event.venue}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <label
                htmlFor="ticket-quantity"
                className="block text-sm font-semibold text-[#0F172A]"
              >
                Number of Tickets
              </label>
              <div className="mt-2 flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Decrease tickets"
                  disabled={tickets <= 1}
                  onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="ticket-quantity"
                  type="number"
                  min={1}
                  max={event.seats_available}
                  step={1}
                  value={tickets}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10)
                    if (Number.isNaN(parsed)) {
                      setTickets(1)
                    } else {
                      setTickets(Math.max(1, Math.min(event.seats_available, parsed)))
                    }
                  }}
                  className="w-24 rounded-xl border border-slate-200 py-2 text-center text-base font-bold text-[#0F172A] outline-none focus:border-[#6366F1]"
                />
                <button
                  type="button"
                  aria-label="Increase tickets"
                  disabled={tickets >= event.seats_available}
                  onClick={() =>
                    setTickets((prev) => Math.min(event.seats_available, prev + 1))
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {tickets} × {formatCurrency(unitPrice)}
                </p>
                <p className="text-sm font-semibold text-[#0F172A]">Total Amount</p>
              </div>
              <p className="text-2xl font-extrabold text-[#6366F1]">
                {formatCurrency(totalAmount)}
              </p>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
                {error}
              </div>
            )}

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:brightness-110 disabled:opacity-60"
              >
                {submitting ? 'Confirming...' : 'Confirm Booking'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
