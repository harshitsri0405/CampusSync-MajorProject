import { useEffect, useState } from 'react'
import { Receipt, Wallet } from 'lucide-react'
import { parentFees } from '../api.js'

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm'
const rupee = (n) => `Rs. ${Number(n || 0).toLocaleString('en-IN')}`
const fmtDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : ''

const STATUS = {
  paid: { label: 'Paid', cls: 'bg-emerald-50 text-emerald-700' },
  partial: { label: 'Partly paid', cls: 'bg-amber-50 text-amber-700' },
  pending: { label: 'Pending', cls: 'bg-slate-100 text-slate-600' },
  overdue: { label: 'Overdue', cls: 'bg-red-50 text-red-700' },
}

function Tile({ label, value, tone = 'text-slate-900' }) {
  return (
    <div className={`${card} p-5`}>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className={`mt-2 text-2xl font-semibold tracking-tight ${tone}`}>{value}</p>
    </div>
  )
}

export default function ParentFees({ token }) {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    parentFees(token)
      .then((x) => alive && setD(x))
      .catch((e) => alive && setError(e?.message || 'Could not load fees.'))
    return () => {
      alive = false
    }
  }, [token])

  if (error) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>
  if (!d) return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />

  const { summary, items, payments } = d
  const paidPct = summary.total ? Math.round((summary.paid * 100) / summary.total) : 0

  if (items.length === 0) {
    return (
      <div className={`${card} flex flex-col items-center p-12 text-center`}>
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <Wallet size={22} />
        </span>
        <p className="mt-3 font-semibold text-slate-900">No fee record yet</p>
        <p className="mt-1 text-sm text-slate-500">Fee details appear here once the college adds them.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Total fees" value={rupee(summary.total)} />
        <Tile label="Paid" value={rupee(summary.paid)} tone="text-emerald-600" />
        <Tile label="Due" value={rupee(summary.due)} />
        <Tile label="Overdue" value={rupee(summary.overdue)} tone={summary.overdue ? 'text-red-600' : 'text-slate-900'} />
      </div>

      <div className={`${card} p-5`}>
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-slate-700">Payment progress</span>
          <span className="font-semibold text-slate-900">{paidPct}% paid</span>
        </div>
        <div className="mt-3 h-2.5 rounded-full bg-slate-100">
          <div className="h-2.5 rounded-full bg-emerald-500" style={{ width: `${paidPct}%` }} />
        </div>
      </div>

      <div className={card}>
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="font-semibold text-slate-900">Fee items</h3>
        </div>
        <ul className="divide-y divide-slate-100">
          {items.map((i, idx) => {
            const st = STATUS[i.status] || STATUS.pending
            return (
              <li key={idx} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">{i.name}</p>
                  <p className="text-xs text-slate-500">Due {fmtDate(i.due_date)}</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-900">{rupee(i.amount)}</p>
                    {i.due > 0 && i.paid > 0 && (
                      <p className="text-xs text-slate-500">{rupee(i.due)} left</p>
                    )}
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${st.cls}`}>{st.label}</span>
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      <div className={card}>
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="font-semibold text-slate-900">Payment history</h3>
        </div>
        {payments.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">No payments recorded yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {payments.map((p, idx) => (
              <li key={idx} className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                    <Receipt size={16} />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{p.fee_name}</p>
                    <p className="text-xs text-slate-500">
                      {fmtDate(p.paid_on)} · {p.mode} · Receipt {p.receipt_no}
                    </p>
                  </div>
                </div>
                <p className="text-sm font-semibold text-slate-900">{rupee(p.amount)}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}