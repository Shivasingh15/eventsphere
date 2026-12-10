import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Ticket,
  User as UserIcon,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export function Navbar() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  if (!user) return null

  const navItems = [
    { to: '/', label: 'Discover Events', icon: CalendarDays },
    { to: '/bookings', label: 'My Bookings', icon: Ticket },
    ...(user.role === 'admin'
      ? [{ to: '/admin', label: 'Admin Console', icon: LayoutDashboard }]
      : []),
  ]

  const isActive = (path: string) => location.pathname === path

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#0F172A]/95 text-white backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] shadow-md shadow-indigo-500/30 transition-transform group-hover:scale-105">
            <Ticket className="h-5 w-5 text-white" />
          </div>
          <div className="flex items-center">
            <span className="whitespace-nowrap text-lg font-bold tracking-tight">EventSphere</span>
            <span className="ml-2 hidden whitespace-nowrap rounded-full bg-indigo-500/20 px-2 py-0.5 text-[11px] font-medium text-indigo-300 xl:inline-block">
              Live Ticketing
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1.5 lg:flex">
          {navItems.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-medium transition-all ${
                isActive(to)
                  ? 'bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] text-white shadow-sm shadow-indigo-500/30'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center gap-3 lg:flex">
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-700/80 bg-slate-800/70 px-3 py-1.5">
            {user.role === 'admin' ? (
              <ShieldCheck className="h-4 w-4 shrink-0 text-violet-400" />
            ) : (
              <UserIcon className="h-4 w-4 shrink-0 text-indigo-400" />
            )}
            <div className="text-left">
              <p className="max-w-[140px] truncate whitespace-nowrap text-xs font-semibold leading-none text-white">
                {user.full_name}
              </p>
              <p className="mt-0.5 text-[11px] uppercase tracking-wider text-slate-400">
                {user.role}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-rose-500/50 hover:bg-rose-500/10 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            Sign Out
          </button>
        </div>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-800 bg-[#0F172A] px-4 py-4 lg:hidden">
          <div className="mb-3 flex items-center justify-between rounded-xl bg-slate-800/70 px-3 py-2.5">
            <div>
              <p className="text-sm font-semibold">{user.full_name}</p>
              <p className="text-xs text-slate-400">{user.email}</p>
            </div>
            <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-xs font-semibold uppercase text-indigo-300">
              {user.role}
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            {navItems.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                  isActive(to)
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                logout()
              }}
              className="mt-2 flex items-center gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm font-medium text-rose-300"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </header>
  )
}
