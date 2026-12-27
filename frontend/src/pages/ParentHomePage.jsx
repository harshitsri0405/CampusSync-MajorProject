import { useEffect, useState } from 'react'
import {
  CalendarCheck,
  Wallet,
  CircleCheck,
  Sparkles,
  ChevronRight,
  Megaphone,
  TriangleAlert,
} from 'lucide-react'
import { parentOverview } from '../api.js'

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm'
const rupee = (n) => `Rs. ${Number(n || 0).toLocaleString('en-IN')}`
const fmtDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : ''
const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'S'

function Bar({ value, tone = 'orange', marker }) {
  const colors = { orange: 'bg-orange-500', green: 'bg-emerald-500', red: 'bg-red-500' }
  const pct = Math.max(0, Math.min(100, value || 0))
  return (
    <div className="relative mt-4 h-2 rounded-full bg-slate-100">
      <div className={`h-2 rounded-full ${colors[tone]}`} style={{ width: `${pct}%` }} />
      {marker != null && (
        <span
          className="absolute -top-1 h-4 w-0.5 rounded bg-slate-400"
          style={{ left: `${marker}%` }}
          title={`Required: ${marker}%`}
        />
      )}
    </div>
  )
}

function StatCard({ icon: Icon, iconBg, label, value, hint, children }) {
  return (
    <div className={`${card} p-5`}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconBg}`}>
          <Icon size={18} />
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-sm text-slate-500">{hint}</p>
      {children}
    </div>
  )
}

function Skeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-32 rounded-2xl bg-slate-200" />
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 rounded-2xl bg-slate-200" />
        ))}
      </div>
      <div className="h-56 rounded-2xl bg-slate-200" />
    </div>
  )
}

export default function ParentHome({ token, goTo }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    parentOverview(token)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e?.message || 'Could not load the overview.'))
    return () => {
      alive = false
    }
  }, [token])

  if (error) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>
  if (!data) return <Skeleton />

  const { ward, attendance, fees, notices } = data
  const hasAtt = attendance.total > 0
  const attTone = !hasAtt ? 'orange' : attendance.at_risk ? 'red' : 'green'
  const paidPct = fees.total ? Math.round((fees.paid * 100) / fees.total) : 0

  return (
    <div className="space-y-6">
      {/* Ward hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500 via-orange-500 to-orange-600 p-6 text-white shadow-sm md:p-7">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-white/10" />
        <div className="relative flex flex-wrap items-center gap-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 text-xl font-semibold ring-1 ring-white/30">
            {initials(ward.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wider text-orange-100">Your ward</p>
            <h2 className="truncate text-2xl font-semibold">{ward.name}</h2>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium">
              <span className="rounded-full bg-white/20 px-3 py-1">ID {ward.college_id}</span>
              {ward.course && <span className="rounded-full bg-white/20 px-3 py-1">{ward.course}</span>}
              {ward.semester && (
                <span className="rounded-full bg-white/20 px-3 py-1">Semester {ward.semester}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          icon={CalendarCheck}
          iconBg={
            attTone === 'red'
              ? 'bg-red-50 text-red-600'
              : attTone === 'green'
                ? 'bg-emerald-50 text-emerald-600'
                : 'bg-orange-50 text-orange-600'
          }
          label="Attendance"
          value={hasAtt ? `${attendance.percentage}%` : '--'}
          hint={
            hasAtt
              ? `${attendance.present} of ${attendance.total} classes attended`
              : 'No classes recorded yet'
          }
        >
          {hasAtt && (
            <>
              <Bar value={attendance.percentage} tone={attTone} marker={attendance.required} />
              <p
                className={`mt-2 flex items-center gap-1 text-xs font-medium ${
                  attendance.at_risk ? 'text-red-600' : 'text-emerald-600'
                }`}
              >
                {attendance.at_risk ? <TriangleAlert size={14} /> : <CircleCheck size={14} />}
                {attendance.at_risk
                  ? `Below the required ${attendance.required}%`
                  : `Meets the required ${attendance.required}%`}
              </p>
            </>
          )}
        </StatCard>

        <StatCard
          icon={Wallet}
          iconBg={fees.overdue ? 'bg-red-50 text-red-600' : 'bg-orange-50 text-orange-600'}
          label="Fee due"
          value={rupee(fees.due)}
          hint={fees.overdue ? `${rupee(fees.overdue)} is overdue` : 'Nothing overdue'}
        >
          <button
            onClick={() => goTo('fees')}
            className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-orange-600 hover:underline"
          >
            View fee details <ChevronRight size={16} />
          </button>
        </StatCard>

        <StatCard
          icon={CircleCheck}
          iconBg="bg-emerald-50 text-emerald-600"
          label="Fee paid"
          value={rupee(fees.paid)}
          hint={`of ${rupee(fees.total)} total`}
        >
          {fees.total > 0 && (
            <>
              <Bar value={paidPct} tone="green" />
              <p className="mt-2 text-xs font-medium text-slate-500">{paidPct}% paid</p>
            </>
          )}
        </StatCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Notices */}
        <div className={`${card} lg:col-span-2`}>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 className="font-semibold text-slate-900">Latest notices</h3>
            <button
              onClick={() => goTo('notices')}
              className="inline-flex items-center gap-1 text-sm font-medium text-orange-600 hover:underline"
            >
              View all <ChevronRight size={16} />
            </button>
          </div>
          {notices.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No notices yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {notices.map((n) => (
                <li key={n.id} className="flex items-start gap-3 px-5 py-4">
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      n.is_important ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Megaphone size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900">{n.title}</p>
                    <p className="mt-0.5 text-xs capitalize text-slate-500">
                      {n.category} · {fmtDate(n.posted_on)}
                    </p>
                  </div>
                  {n.is_important && (
                    <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600">
                      Important
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Quick actions */}
        <div className="space-y-3">
          <button
            onClick={() => goTo('digest')}
            className="w-full rounded-2xl border border-orange-200 bg-orange-50 p-5 text-left transition hover:border-orange-300 hover:shadow-sm"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white">
              <Sparkles size={18} />
            </span>
            <p className="mt-3 font-semibold text-slate-900">Weekly Digest</p>
            <p className="mt-1 text-sm text-slate-600">
              A plain-English summary of this week's attendance, assignments, exams and fees.
            </p>
          </button>
          {[
            { id: 'attendance', label: 'Check attendance', icon: CalendarCheck },
            { id: 'results', label: 'See results', icon: CircleCheck },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => goTo(id)}
              className={`${card} flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium text-slate-800 transition hover:border-slate-300`}
            >
              <span className="flex items-center gap-3">
                <Icon size={18} className="text-slate-500" /> {label}
              </span>
              <ChevronRight size={16} className="text-slate-400" />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}