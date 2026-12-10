import { useState } from 'react'
import { Eye, EyeOff, Lock, Mail, ShieldCheck, Sparkles, Ticket, User as UserIcon } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { ApiError } from '../services/api'

export function AuthPage() {
  const { login, register } = useAuth()
  const { showToast } = useToast()

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      if (mode === 'login') {
        await login(email.trim(), password)
        showToast('Welcome back to EventSphere!', 'success')
      } else {
        await register(fullName.trim(), email.trim(), password)
        showToast('Account created! Start exploring upcoming events.', 'success')
      }
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Unable to reach the EventSphere API server. Please ensure the backend is running.'
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setMode('login')
    setEmail(demoEmail)
    setPassword(demoPassword)
    setError(null)
  }

  return (
    <div className="grid min-h-screen w-full grid-cols-1 overflow-x-hidden bg-[#F8FAFC] lg:grid-cols-12">
      <div className="relative flex flex-col justify-between overflow-hidden bg-[#0F172A] p-8 text-white lg:col-span-6 lg:p-14">
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#6366F1]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-[#8B5CF6]/20 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] shadow-lg shadow-indigo-500/30">
            <Ticket className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">EventSphere</h1>
            <p className="text-xs font-medium text-indigo-300">Precision Event Ticketing</p>
          </div>
        </div>

        <div className="relative my-10 max-w-lg">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1 text-xs font-semibold text-indigo-200">
            <Sparkles className="h-3.5 w-3.5" />
            Atomic Seat Reservation & QR Digital Passes
          </span>
          <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            Discover extraordinary live events and book in seconds.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-300">
            Browse curated concerts, developer conferences, stadium sports, and theatre
            performances with real-time seat inventory and instant cancellations.
          </p>

          <div className="mt-8 grid grid-cols-3 gap-4 border-t border-slate-800 pt-6">
            <div>
              <p className="text-2xl font-extrabold text-white">100%</p>
              <p className="text-xs text-slate-400">Concurrency-Safe Seats</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-[#10B981]">Instant</p>
              <p className="text-xs text-slate-400">QR Ticket Pass</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-indigo-400">1-Click</p>
              <p className="text-xs text-slate-400">Seat Restoration</p>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-slate-500">
          Built with Software Craftsmanship & TDD • EventSphere Platform
        </p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-8">
          <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setError(null)
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'login'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register')
                setError(null)
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'register'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Create Account
            </button>
          </div>

          <h3 className="mt-6 text-2xl font-bold text-[#0F172A]">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {mode === 'login'
              ? 'Enter your credentials to access your tickets and events.'
              : 'Join EventSphere to reserve seats for upcoming live experiences.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-fullname" className="block text-xs font-semibold text-slate-600">
                  Full Name
                </label>
                <div className="relative mt-1">
                  <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Shiva Singh"
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#6366F1] focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-600">
                Email Address
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#6366F1] focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-600">
                Password
              </label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter password'}
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-[#6366F1] focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:brightness-110 disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create My Account'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Quick Demo Credentials
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemo('alex@eventsphere.io', 'Customer@123')}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-[#6366F1]"
              >
                <UserIcon className="h-3.5 w-3.5" />
                Demo Customer
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin@eventsphere.io', 'Admin@12345')}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-violet-300 hover:bg-violet-50 hover:text-[#8B5CF6]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Demo Admin
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
