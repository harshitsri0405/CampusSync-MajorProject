import { useEffect, useState } from 'react'
import {
  Sparkles,
  RefreshCw,
  CalendarCheck,
  ClipboardList,
  CalendarClock,
  Wallet,
  Megaphone,
  CircleCheck,
  Eye,
  TriangleAlert,
  Info,
} from 'lucide-react'
import { parentDigest } from '../api.js'

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm'

const fmt = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : ''

const TONE = {
  good: {
    label: 'On track',
    icon: CircleCheck,
    hero: 'from-emerald-500 to-emerald-600',
    badge: 'bg-emerald-50 text-emerald-700',
    dot: 'bg-emerald-500',
    iconBox: 'bg-emerald-50 text-emerald-600',
  },
  watch: {
    label: 'Keep an eye',
    icon: Eye,
    hero: 'from-amber-500 to-orange-500',
    badge: 'bg-amber-50 text-amber-700',
    dot: 'bg-amber-500',
    iconBox: 'bg-amber-50 text-amber-600',
  },
  alert: {
    label: 'Needs attention',
    icon: TriangleAlert,
    hero: 'from-red-500 to-red-600',
    badge: 'bg-red-50 text-red-700',
    dot: 'bg-red-500',
    iconBox: 'bg-red-50 text-red-600',
  },
}

const SECTION_ICON = {
  attendance: CalendarCheck,
  assignments: ClipboardList,
  exams: CalendarClock,
  fees: Wallet,
  notices: Megaphone,
}

export default function ParentDigest({ token }) {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const load = () => {
    setLoading(true)
    setError('')
    parentDigest(token)
      .then(setD)
      .catch((e) => setError(e?.message || 'Could not load the digest.'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [token])

  if (error) {
    return (
      <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
        {error}
        <button onClick={load} className="ml-3 font-medium underline">
          Try again
        </button>
      </div>
    )
  }
  if (!d) return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />

  const overall = TONE[d.overall_status] || TONE.good
  const OverallIcon = overall.icon

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div
        className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${overall.hero} p-6 text-white shadow-sm md:p-7`}
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-white/10" />
        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-medium uppercase tracking-wider">
              <Sparkles size={14} /> Smart Weekly Digest
            </span>
            <button
              onClick={load}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1.5 text-xs font-medium hover:bg-white/30 disabled:opacity-60"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>
          <h2 className="mt-4 text-2xl font-semibold leading-snug md:text-3xl">{d.headline}</h2>
          <p className="mt-2 text-sm text-white/80">
            {d.ward_name} · {fmt(d.from)} to {fmt(d.to)}
          </p>
          <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-slate-800">
            <OverallIcon size={16} /> {overall.label}
          </span>
        </div>
      </div>

      {/* Sections */}
      <div className="grid gap-4 md:grid-cols-2">
        {d.sections.map((s) => {
          const tone = TONE[s.status] || TONE.good
          const Icon = SECTION_ICON[s.key] || Sparkles
          return (
            <div key={s.key} className={`${card} p-5`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone.iconBox}`}>
                    <Icon size={18} />
                  </span>
                  <h3 className="font-semibold text-slate-900">{s.title}</h3>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${tone.badge}`}>
                  {tone.label}
                </span>
              </div>
              <ul className="mt-4 space-y-2.5">
                {s.points.map((p, i) => (
                  <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-slate-700">
                    <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${tone.dot}`} />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>

      <p className="flex items-start gap-2 text-xs text-slate-500">
        <Info size={14} className="mt-0.5 shrink-0" />
        {d.note}
      </p>
    </div>
  )
}