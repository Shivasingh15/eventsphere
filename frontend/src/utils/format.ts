export function formatCurrency(amount: string | number): string {
  const num = typeof amount === 'string' ? Number.parseFloat(amount) : amount
  if (Number.isNaN(num)) return '₹0.00'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num)
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function isEventPast(iso: string): boolean {
  const timestamp = new Date(iso).getTime()
  if (Number.isNaN(timestamp)) return false
  return timestamp <= Date.now()
}

export function toLocalDateTimeInputValue(iso?: string): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export interface CategoryTheme {
  gradient: string
  badgeBg: string
  badgeText: string
  label: string
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  concert: {
    gradient: 'from-indigo-600 via-violet-600 to-fuchsia-600',
    badgeBg: 'bg-violet-100',
    badgeText: 'text-violet-700',
    label: 'Concert',
  },
  conference: {
    gradient: 'from-slate-900 via-indigo-800 to-blue-600',
    badgeBg: 'bg-indigo-100',
    badgeText: 'text-indigo-700',
    label: 'Conference',
  },
  sports: {
    gradient: 'from-emerald-600 via-teal-600 to-cyan-600',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-700',
    label: 'Sports',
  },
  theatre: {
    gradient: 'from-rose-600 via-pink-600 to-amber-500',
    badgeBg: 'bg-rose-100',
    badgeText: 'text-rose-700',
    label: 'Theatre',
  },
}

export function getCategoryTheme(category: string): CategoryTheme {
  const normalized = category.trim().toLowerCase()
  return (
    CATEGORY_THEMES[normalized] ?? {
      gradient: 'from-slate-800 via-indigo-700 to-violet-600',
      badgeBg: 'bg-slate-100',
      badgeText: 'text-slate-700',
      label: category.charAt(0).toUpperCase() + category.slice(1),
    }
  )
}
