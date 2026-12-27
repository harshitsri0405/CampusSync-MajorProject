import { useEffect, useState } from 'react'
import { GraduationCap } from 'lucide-react'
import { parentResults } from '../api.js'

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm'
const show = (v) => (v === null || v === undefined ? null : v)

export default function ParentResults({ token }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [sem, setSem] = useState(null)

  useEffect(() => {
    let alive = true
    parentResults(token)
      .then((d) => {
        if (!alive) return
        setData(d)
        if (d.semesters.length) setSem(d.semesters[d.semesters.length - 1].semester)
      })
      .catch((e) => alive && setError(e?.message || 'Could not load results.'))
    return () => {
      alive = false
    }
  }, [token])

  if (error) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>
  if (!data) return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />

  if (data.semesters.length === 0) {
    return (
      <div className={`${card} flex flex-col items-center p-12 text-center`}>
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <GraduationCap size={22} />
        </span>
        <p className="mt-3 font-semibold text-slate-900">No published results yet</p>
        <p className="mt-1 text-sm text-slate-500">Results appear here once the college publishes them.</p>
      </div>
    )
  }

  const current = data.semesters.find((s) => s.semester === sem) || data.semesters[0]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {data.semesters.map((s) => (
          <button
            key={s.semester}
            onClick={() => setSem(s.semester)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              s.semester === current.semester
                ? 'bg-orange-500 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            Semester {s.semester}
          </button>
        ))}
      </div>

      <div className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <h3 className="font-semibold text-slate-900">Semester {current.semester} marks</h3>
          {current.percentage !== null && (
            <span className="rounded-full bg-orange-50 px-3 py-1.5 text-sm font-medium text-orange-700">
              Average: {current.percentage}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Subject</th>
                <th className="px-3 py-3 text-right">Credits</th>
                <th className="px-3 py-3 text-right">Internal</th>
                <th className="px-3 py-3 text-right">External</th>
                <th className="px-5 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {current.subjects.map((s, i) => (
                <tr key={i}>
                  <td className="px-5 py-3.5 font-medium text-slate-900">{s.subject}</td>
                  <td className="px-3 py-3.5 text-right text-slate-600">{show(s.credits) ?? '-'}</td>
                  <td className="px-3 py-3.5 text-right text-slate-600">{show(s.internal) ?? '-'}</td>
                  <td className="px-3 py-3.5 text-right text-slate-600">
                    {show(s.external) ?? <span className="text-xs text-slate-400">Awaiting</span>}
                  </td>
                  <td className="px-5 py-3.5 text-right font-semibold text-slate-900">
                    {show(s.total) ?? '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs text-slate-500">
        Only results published by the college are shown. Marks are shown as recorded.
      </p>
    </div>
  )
}