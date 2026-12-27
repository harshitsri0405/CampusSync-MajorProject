import { useEffect, useState } from 'react'
import { CircleCheck, TriangleAlert, CalendarX2 } from 'lucide-react'
import { parentAttendance } from '../api.js'

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm'
const fmtDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : ''

function Ring({ value, atRisk }) {
  const r = 54
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(100, value))
  const color = atRisk ? '#DC2626' : '#059669'
  return (
    <div className="relative h-36 w-36">
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
        <circle cx="64" cy="64" r={r} fill="none" stroke="#E2E8F0" strokeWidth="12" />
        <circle
          cx="64"
          cy="64"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * pct) / 100}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-semibold text-slate-900">{value}%</span>
        <span className="text-xs text-slate-500">overall</span>
      </div>
    </div>
  )
}

function Mini({ label, value, tone }) {
  const tones = { slate: 'text-slate-900', green: 'text-emerald-600', red: 'text-red-600' }
  return (
    <div className="rounded-xl bg-slate-50 p-4 text-center">
      <p className={`text-2xl font-semibold ${tones[tone]}`}>{value}</p>
      <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
    </div>
  )
}

export default function ParentAttendance({ token }) {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    parentAttendance(token)
      .then((x) => alive && setD(x))
      .catch((e) => alive && setError(e?.message || 'Could not load attendance.'))
    return () => {
      alive = false
    }
  }, [token])

  if (error) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>
  if (!d) return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />

  if (d.total === 0) {
    return (
      <div className={`${card} flex flex-col items-center p-12 text-center`}>
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <CalendarX2 size={22} />
        </span>
        <p className="mt-3 font-semibold text-slate-900">No attendance recorded yet</p>
        <p className="mt-1 text-sm text-slate-500">It will appear here once classes are marked.</p>
      </div>
    )
  }

  const needed = d.at_risk
    ? Math.max(Math.ceil((d.required * d.total - 100 * d.present) / (100 - d.required)), 1)
    : 0

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className={`${card} p-6`}>
        <div className="flex flex-wrap items-center gap-8">
          <Ring value={d.percentage} atRisk={d.at_risk} />
          <div className="min-w-[240px] flex-1">
            <div className="grid grid-cols-3 gap-3">
              <Mini label="Present" value={d.present} tone="green" />
              <Mini label="Absent" value={d.absent} tone={d.absent ? 'red' : 'slate'} />
              <Mini label="Total" value={d.total} tone="slate" />
            </div>
            <div
              className={`mt-4 flex items-start gap-2 rounded-xl p-3 text-sm ${
                d.at_risk ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {d.at_risk ? <TriangleAlert size={18} className="mt-0.5 shrink-0" /> : <CircleCheck size={18} className="mt-0.5 shrink-0" />}
              <p>
                {d.at_risk
                  ? `Attendance is below the required ${d.required}%. Attending the next ${needed} classes in a row will bring it back to ${d.required}%.`
                  : `Attendance meets the required ${d.required}%.`}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Subjects */}
      <div className={card}>
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="font-semibold text-slate-900">Subject-wise attendance</h3>
        </div>
        <ul className="divide-y divide-slate-100">
          {d.subjects.map((s) => (
            <li key={s.subject} className="px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{s.subject}</p>
                  <p className="text-xs text-slate-500">
                    {s.present} of {s.total} classes
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      s.status === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {s.status === 'ok' ? 'On track' : 'Low'}
                  </span>
                  <span className="w-14 text-right text-sm font-semibold text-slate-900">{s.percentage}%</span>
                </div>
              </div>
              <div className="relative mt-3 h-2 rounded-full bg-slate-100">
                <div
                  className={`h-2 rounded-full ${s.status === 'ok' ? 'bg-emerald-500' : 'bg-red-500'}`}
                  style={{ width: `${Math.min(100, s.percentage)}%` }}
                />
                <span
                  className="absolute -top-1 h-4 w-0.5 rounded bg-slate-400"
                  style={{ left: `${d.required}%` }}
                  title={`Required: ${d.required}%`}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Recent */}
      <div className={card}>
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="font-semibold text-slate-900">Recent classes</h3>
        </div>
        <ul className="divide-y divide-slate-100">
          {d.recent.map((r, i) => (
            <li key={i} className="flex items-center justify-between px-5 py-3">
              <div>
                <p className="text-sm font-medium text-slate-900">{r.subject}</p>
                <p className="text-xs text-slate-500">{fmtDate(r.date)}</p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                  r.status === 'present' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                }`}
              >
                {r.status}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}