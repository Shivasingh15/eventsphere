import { useState } from 'react'
import { PlusCircle, X } from 'lucide-react'
import type { EventItem } from '../types'

interface AddSeatsModalProps {
  event: EventItem | null
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (seats: number) => void
}

export function AddSeatsModal({
  event,
  isSubmitting,
  onClose,
  onSubmit,
}: AddSeatsModalProps) {
  const [seats, setSeats] = useState('25')

  if (!event) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = Number.parseInt(seats, 10)
    if (!Number.isNaN(parsed) && parsed >= 1) {
      onSubmit(parsed)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-[#0F172A] px-6 py-4 text-white">
          <div className="flex items-center gap-2">
            <PlusCircle className="h-5 w-5 text-[#10B981]" />
            <h2 className="text-lg font-bold">Add Seat Capacity</h2>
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

        <form onSubmit={handleSubmit} className="p-6">
          <p className="text-sm font-semibold text-[#0F172A]">{event.name}</p>
          <p className="mt-1 text-xs text-slate-500">
            Current availability: {event.seats_available} / {event.total_seats} seats
          </p>

          <div className="mt-4">
            <label htmlFor="seats-to-add" className="block text-xs font-semibold text-slate-600">
              Seats to Add
            </label>
            <input
              id="seats-to-add"
              type="number"
              min={1}
              step={1}
              required
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-[#6366F1]"
            />
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-[#10B981] px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
            >
              {isSubmitting ? 'Updating...' : 'Save Seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
