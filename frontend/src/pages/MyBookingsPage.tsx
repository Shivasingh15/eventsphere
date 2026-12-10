import { useCallback, useEffect, useMemo, useState } from 'react'
import { Calendar, MapPin, QrCode, Ticket, X, XCircle } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useToast } from '../context/ToastContext'
import { ApiError, cancelBooking, fetchMyBookings } from '../services/api'
import type { BookingItem } from '../types'
import { formatCurrency, formatDateTime, isEventPast } from '../utils/format'

export function MyBookingsPage() {
  const { showToast } = useToast()
  const [bookings, setBookings] = useState<BookingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<'all' | 'confirmed' | 'cancelled'>('all')
  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [qrBooking, setQrBooking] = useState<BookingItem | null>(null)

  const loadBookings = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchMyBookings()
      setBookings(data)
    } catch {
      showToast('Failed to load your bookings.', 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    void loadBookings()
  }, [loadBookings])

  const filteredBookings = useMemo(() => {
    if (statusFilter === 'all') return bookings
    return bookings.filter((b) => b.status === statusFilter)
  }, [bookings, statusFilter])

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return
    setCancelling(true)
    try {
      const updated = await cancelBooking(cancelTarget.id)
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)))
      showToast(
        `Cancelled ${updated.booking_reference}. ${updated.tickets} seat(s) returned.`,
        'success',
      )
      setCancelTarget(null)
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to cancel booking.'
      showToast(msg, 'error')
    } finally {
      setCancelling(false)
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#0F172A]">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-500">
            View your digital ticket passes, booking history, and manage upcoming reservations.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {(['all', 'confirmed', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === tab
                  ? 'bg-[#0F172A] text-white'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-8 space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#6366F1]">
            <Ticket className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#0F172A]">No bookings to show</h2>
          <p className="mt-1 text-sm text-slate-500">
            Once you book tickets for an event, your passes and reservation receipts will appear
            here.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {filteredBookings.map((booking) => {
            const canCancel =
              booking.status === 'confirmed' && !isEventPast(booking.event.date_time)

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-[#0F172A]">
                      {booking.booking_reference}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="text-xs text-slate-400">
                      Booked {formatDateTime(booking.booked_at)}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-[#0F172A]">{booking.event.name}</h3>

                  <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-[#6366F1]" />
                      {formatDateTime(booking.event.date_time)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-[#8B5CF6]" />
                      {booking.event.venue}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-start gap-3 border-t border-slate-100 pt-4 sm:items-end sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs font-medium text-slate-500">
                      {booking.tickets} ticket(s) × {formatCurrency(booking.unit_price)}
                    </p>
                    <p className="text-xl font-extrabold text-[#0F172A]">
                      {formatCurrency(booking.total_price)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {booking.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => setQrBooking(booking)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-[#6366F1] transition hover:bg-indigo-100"
                      >
                        <QrCode className="h-4 w-4" />
                        Ticket Pass
                      </button>
                    )}

                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                      >
                        <XCircle className="h-4 w-4" />
                        Cancel Booking
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title="Cancel this booking?"
        description={
          cancelTarget
            ? `You are about to cancel ${cancelTarget.tickets} ticket(s) for "${cancelTarget.event.name}" (${cancelTarget.booking_reference}). Seats will be released immediately.`
            : ''
        }
        confirmLabel="Confirm Cancellation"
        isSubmitting={cancelling}
        onConfirm={() => void handleConfirmCancel()}
        onCancel={() => setCancelTarget(null)}
      />

      {qrBooking && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-[#6366F1]">
                {qrBooking.booking_reference}
              </span>
              <button
                type="button"
                aria-label="Close pass"
                onClick={() => setQrBooking(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <h3 className="mt-2 text-lg font-bold text-[#0F172A]">{qrBooking.event.name}</h3>
            <p className="text-xs text-slate-500">{formatDateTime(qrBooking.event.date_time)}</p>
            <div className="my-5 inline-flex rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
              <QRCodeSVG
                value={JSON.stringify({
                  ref: qrBooking.booking_reference,
                  event: qrBooking.event.event_code,
                  tickets: qrBooking.tickets,
                })}
                size={164}
                fgColor="#0F172A"
              />
            </div>
            <p className="text-xs font-medium text-slate-600">
              Admits {qrBooking.tickets} guest(s) • {qrBooking.event.venue}
            </p>
          </div>
        </div>
      )}
    </main>
  )
}
