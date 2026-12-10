import { Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import type { EventSearchFilters } from '../types'

interface SearchFilterBarProps {
  filters: EventSearchFilters
  onChange: (next: EventSearchFilters) => void
  onReset: () => void
}

const CATEGORIES = [
  { value: '', label: 'All Categories' },
  { value: 'concert', label: 'Concerts' },
  { value: 'conference', label: 'Conferences' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
]

export function SearchFilterBar({ filters, onChange, onReset }: SearchFilterBarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false)

  const update = (patch: Partial<EventSearchFilters>) => {
    onChange({ ...filters, ...patch })
  }

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            aria-label="Search events"
            value={filters.q || ''}
            onChange={(e) => update({ q: e.target.value })}
            placeholder="Search by event name, code, or venue..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm text-[#0F172A] outline-none transition focus:border-[#6366F1] focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              aria-label="Filter by category"
              value={filters.category || ''}
              onChange={(e) => update({ category: e.target.value })}
              className="rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-9 pr-8 text-sm font-medium text-[#0F172A] outline-none transition focus:border-[#6366F1] focus:bg-white"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.value || 'all'} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <select
            aria-label="Sort events"
            value={filters.sort_by || 'date_asc'}
            onChange={(e) => update({ sort_by: e.target.value })}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-[#0F172A] outline-none transition focus:border-[#6366F1] focus:bg-white"
          >
            <option value="date_asc">Soonest First</option>
            <option value="date_desc">Latest Date</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="seats_desc">Most Seats Available</option>
          </select>

          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${
              showAdvanced
                ? 'border-[#6366F1] bg-indigo-50 text-[#6366F1]'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            More Filters
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => {
          const active = (filters.category || '') === cat.value
          return (
            <button
              key={cat.value || 'all-pill'}
              type="button"
              onClick={() => update({ category: cat.value })}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                active
                  ? 'bg-[#0F172A] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          )
        })}
      </div>

      {showAdvanced && (
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Venue</label>
            <input
              type="text"
              placeholder="e.g. Mumbai, Pune..."
              value={filters.venue || ''}
              onChange={(e) => update({ venue: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#6366F1]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Min Price (₹)</label>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={filters.min_price || ''}
              onChange={(e) => update({ min_price: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#6366F1]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Max Price (₹)</label>
            <input
              type="number"
              min="0"
              placeholder="5000"
              value={filters.max_price || ''}
              onChange={(e) => update({ max_price: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#6366F1]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">From Date</label>
            <input
              type="date"
              value={filters.start_date ? filters.start_date.slice(0, 10) : ''}
              onChange={(e) =>
                update({
                  start_date: e.target.value ? `${e.target.value}T00:00:00Z` : '',
                })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#6366F1]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">To Date</label>
            <input
              type="date"
              value={filters.end_date ? filters.end_date.slice(0, 10) : ''}
              onChange={(e) =>
                update({
                  end_date: e.target.value ? `${e.target.value}T23:59:59Z` : '',
                })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#6366F1]"
            />
          </div>
        </div>
      )}
    </section>
  )
}
