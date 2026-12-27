import { useEffect, useMemo, useState } from 'react'
import { Check, X, Search, RefreshCw, Inbox } from 'lucide-react'
import { adminParentLinks, adminApproveParentLink, adminRejectParentLink } from '../api.js'

const TABS = [
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'all', label: 'All' },
]

const BADGE = {
  pending: 'bg-amber-50 text-amber-700',
  approved: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-red-50 text-red-700',
}

const fmtDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : ''

function Detail({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="truncate text-sm font-medium text-slate-900">
        {value || <span className="font-normal text-slate-400">Not on record</span>}
      </p>
    </div>
  )
}

export default function AdminParentRequestsPage({ session, token: tokenProp }) {
  const token = tokenProp || session?.token || session?.access_token
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('pending')
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(null)
  const [notice, setNotice] = useState('')

  const load = () => {
    setError('')
    adminParentLinks(token, 'all')
      .then((d) => setItems(d.items))
      .catch((e) => setError(e?.message || 'Could not load parent requests.'))
  }

  useEffect(load, [token])

  const counts = useMemo(() => {
    const c = { pending: 0, approved: 0, rejected: 0, all: 0 }
    ;(items || []).forEach((i) => {
      c[i.status] = (c[i.status] || 0) + 1
      c.all += 1
    })
    return c
  }, [items])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (items || []).filter((i) => {
      if (tab !== 'all' && i.status !== tab) return false
      if (!q) return true
      return [i.parent_name, i.ward_name, i.college_id].some((v) => (v || '').toLowerCase().includes(q))
    })
  }, [items, tab, query])

  const decide = async (item, action) => {
    if (action === 'reject') {
      const msg =
        item.status === 'approved'
          ? `Revoke access for ${item.parent_name}? They will no longer see ${item.ward_name}'s data.`
          : `Reject the request from ${item.parent_name}?`
      if (!window.confirm(msg)) return
    }
    setBusy(item.id)
    setNotice('')
    try {
      if (action === 'approve') await adminApproveParentLink(token, item.id)
      else await adminRejectParentLink(token, item.id)
      setNotice(action === 'approve' ? 'Request approved.' : 'Request rejected.')
      load()
    } catch (e) {
      setError(e?.message || 'Could not update the request.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Parent requests</h2>
          <p className="text-sm text-slate-500">
            Check the details against the student record, then approve or reject. A parent sees their
            ward's data only after approval.
          </p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {notice && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                tab === t.id
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t.label}
              <span className={`ml-2 text-xs ${tab === t.id ? 'text-orange-100' : 'text-slate-400'}`}>
                {counts[t.id]}
              </span>
            </button>
          ))}
        </div>
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search parent, ward or ID"
            className="w-64 rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-orange-400"
          />
        </div>
      </div>

      {!items && !error && <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />}

      {items && shown.length === 0 && (
        <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <Inbox size={22} />
          </span>
          <p className="mt-3 font-semibold text-slate-900">No requests here</p>
          <p className="mt-1 text-sm text-slate-500">
            {tab === 'pending' ? 'New parent requests will appear here.' : 'Nothing matches this view.'}
          </p>
        </div>
      )}

      <ul className="space-y-3">
        {shown.map((i) => (
          <li key={i.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-base font-semibold text-slate-900">{i.parent_name}</p>
                <p className="text-sm text-slate-500">
                  wants to view <span className="font-medium text-slate-700">{i.ward_name}</span> (
                  {i.college_id})
                  {i.course ? ` · ${i.course}` : ''}
                  {i.semester ? ` · Semester ${i.semester}` : ''}
                </p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${BADGE[i.status]}`}>
                {i.status}
              </span>
            </div>

            <div className="mt-4 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-4">
              <Detail label="Father's name" value={i.father_name} />
              <Detail label="Mother's name" value={i.mother_name} />
              <Detail label="Parent contact" value={i.parent_contact} />
              <Detail label="Requested on" value={fmtDate(i.requested_on)} />
            </div>

            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {i.status !== 'approved' && (
                <button
                  disabled={busy === i.id}
                  onClick={() => decide(i, 'approve')}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Check size={16} /> Approve
                </button>
              )}
              {i.status !== 'rejected' && (
                <button
                  disabled={busy === i.id}
                  onClick={() => decide(i, 'reject')}
                  className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
                >
                  <X size={16} /> {i.status === 'approved' ? 'Revoke access' : 'Reject'}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}