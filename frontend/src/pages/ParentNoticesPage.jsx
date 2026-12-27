import { useEffect, useState } from 'react'
import { Megaphone, MapPin, CalendarDays, ChevronDown } from 'lucide-react'
import { parentNotices } from '../api.js'

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm'
const fmtDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : ''

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'important', label: 'Important' },
  { id: 'college', label: 'College' },
  { id: 'department', label: 'Department' },
  { id: 'event', label: 'Events' },
]

export default function ParentNotices({ token }) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(null)

  useEffect(() => {
    let alive = true
    parentNotices(token)
      .then((d) => alive && setItems(d.items))
      .catch((e) => alive && setError(e?.message || 'Could not load notices.'))
    return () => {
      alive = false
    }
  }, [token])

  if (error) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>
  if (!items) return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />

  const shown = items.filter((n) =>
    filter === 'all' ? true : filter === 'important' ? n.is_important : n.category === filter,
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              filter === f.id
                ? 'bg-orange-500 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className={`${card} p-10 text-center text-sm text-slate-500`}>No notices in this category.</div>
      ) : (
        <ul className="space-y-3">
          {shown.map((n) => {
            const isOpen = open === n.id
            return (
              <li key={n.id} className={card}>
                <button
                  onClick={() => setOpen(isOpen ? null : n.id)}
                  className="flex w-full items-start gap-3 p-5 text-left"
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      n.is_important ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Megaphone size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-slate-900">{n.title}</p>
                      {n.is_important && (
                        <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600">
                          Important
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs capitalize text-slate-500">
                      {n.category} · {fmtDate(n.posted_on)}
                      {n.posted_by ? ` · ${n.posted_by}` : ''}
                    </p>
                  </div>
                  <ChevronDown
                    size={18}
                    className={`mt-1 shrink-0 text-slate-400 transition ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {isOpen && (
                  <div className="border-t border-slate-100 px-5 pb-5 pt-4">
                    <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{n.body}</p>
                    {(n.event_date || n.venue) && (
                      <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-600">
                        {n.event_date && (
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays size={15} className="text-orange-600" />
                            {fmtDate(n.event_date)}
                            {n.event_time ? `, ${n.event_time}` : ''}
                          </span>
                        )}
                        {n.venue && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin size={15} className="text-orange-600" />
                            {n.venue}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}