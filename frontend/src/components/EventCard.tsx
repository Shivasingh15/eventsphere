import { Calendar, MapPin, Sparkles, Ticket, Users } from 'lucide-react'
import type { EventItem } from '../types'
import { formatCurrency, formatDateTime, getCategoryTheme, isEventPast } from '../utils/format'

interface EventCardProps {
  event: EventItem
  onBook: (event: EventItem) => void
}

export function EventCard({ event, onBook }: EventCardProps) {
  const theme = getCategoryTheme(event.category)
  const past = isEventPast(event.date_time)
  const soldOut = event.seats_available <= 0
  const disabled = past || soldOut

  const occupancyRatio =
    event.total_seats > 0
      ? Math.max(0, Math.min(100, Math.round((event.seats_available / event.total_seats) * 100)))
      : 0

  const isLowSeats = !soldOut && !past && occupancyRatio <= 20

  const buttonLabel = past
    ? 'Event Started'
    : soldOut
      ? 'Sold Out'
      : 'Book Tickets'

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/10">
      <div className={`relative bg-gradient-to-br ${theme.gradient} p-5 text-white`}>
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide backdrop-blur-sm">
            {theme.label}
          </span>
          <span className="rounded-lg bg-slate-950/35 px-2.5 py-1 font-mono text-xs font-semibold tracking-wider text-white/95">
            {event.event_code}
          </span>
        </div>

        <h3 className="mt-4 line-clamp-2 text-xl font-bold leading-snug tracking-tight">
          {event.name}
        </h3>

        {isLowSeats && (
          <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-semibold text-amber-100">
            <Sparkles className="h-3.5 w-3.5" />
            Selling Fast — Only {event.seats_available} left
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">
          {event.description || 'Reserve your spot for this curated live event experience.'}
        </p>

        <div className="mt-4 space-y-2.5 text-sm text-slate-700">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 shrink-0 text-[#6366F1]" />
            <span className="font-medium">{formatDateTime(event.date_time)}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 shrink-0 text-[#8B5CF6]" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Users className="h-4 w-4 shrink-0 text-[#10B981]" />
            <span>
              {event.seats_available} / {event.total_seats} seats available
            </span>
          </div>
        </div>

        <div className="mt-4">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${
                soldOut
                  ? 'bg-rose-400'
                  : isLowSeats
                    ? 'bg-amber-500'
                    : 'bg-[#10B981]'
              }`}
              style={{ width: `${occupancyRatio}%` }}
            />
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4 mt-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Ticket Price
            </p>
            <p className="text-xl font-extrabold text-[#0F172A]">
              {formatCurrency(event.ticket_price)}
            </p>
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onBook(event)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
              disabled
                ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                : 'bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] text-white shadow-md shadow-indigo-500/25 hover:brightness-110 active:scale-[0.98]'
            }`}
          >
            <Ticket className="h-4 w-4" />
            {buttonLabel}
          </button>
        </div>
      </div>
    </article>
  )
}
