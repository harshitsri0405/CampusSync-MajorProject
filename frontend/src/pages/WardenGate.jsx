import { useEffect, useState } from 'react'
import { Building2, Lock } from 'lucide-react'
import { facultyHostelGate, facultyHostelUnlock, facultyHostelLock } from '../api.js'
import FacultyHostelPage from './FacultyHostelPage.jsx'

export default function WardenGate({ session }) {
  const token = session.access_token
  const [state, setState] = useState('checking') // checking | locked | open
  const [wardenId, setWardenId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    facultyHostelGate(token)
      .then((r) => { if (alive) setState(r.unlocked ? 'open' : 'locked') })
      .catch(() => { if (alive) setState('locked') })
    return () => { alive = false }
  }, [token])

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await facultyHostelUnlock(token, { warden_id: wardenId, password })
      setPassword('')
      setState('open')
    } catch (err) {
      setError(err.message || 'Invalid Warden ID or password.')
    } finally {
      setBusy(false)
    }
  }

  async function lockNow() {
    try { await facultyHostelLock(token) } catch { /* ignore */ }
    setState('locked')
  }

  if (state === 'checking') return <p className="font-body text-sm text-slate-500">Loading...</p>

  if (state === 'open') {
    return (
      <div>
        <div className="max-w-6xl mx-auto flex justify-end mb-2">
          <button onClick={lockNow} className="inline-flex items-center gap-1 font-body text-xs text-slate-600 border border-slate-300 rounded px-3 py-1 hover:bg-slate-50">
            <Lock size={12} /> Lock Hostel Section
          </button>
        </div>
        <FacultyHostelPage session={session} />
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto mt-10 bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex items-center gap-2 mb-1">
        <Building2 size={20} className="text-green-700" />
        <h2 className="font-display text-xl text-slate-900">Warden Verification</h2>
      </div>
      <p className="font-body text-sm text-slate-500 mb-4">
        Enter your Warden ID and password to open the Hostel section. Only authorised wardens can continue.
      </p>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="font-body text-xs text-slate-600">Warden ID</label>
          <input value={wardenId} onChange={(e) => setWardenId(e.target.value)} required autoComplete="off"
            className="w-full border border-slate-300 rounded px-3 py-2 font-body text-sm" />
        </div>
        <div>
          <label className="font-body text-xs text-slate-600">Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="off"
            className="w-full border border-slate-300 rounded px-3 py-2 font-body text-sm" />
        </div>
        {error && <p className="font-body text-sm text-red-600">{error}</p>}
        <button disabled={busy} className="w-full bg-green-700 text-white font-body text-sm rounded py-2 disabled:opacity-60">
          {busy ? 'Verifying...' : 'Verify and Open'}
        </button>
      </form>
    </div>
  )
}