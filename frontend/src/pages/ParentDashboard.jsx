import { useEffect, useState } from 'react'
import {
  House,
  User,
  CalendarCheck,
  GraduationCap,
  Wallet,
  Bell,
  Sparkles,
  LogOut,
  Clock,
  School,
} from 'lucide-react'
import { parentWard } from '../api.js'
import ParentHome from './ParentHomePage.jsx'
import ParentProfile from './ParentProfilePage.jsx'
import ParentAttendance from './ParentAttendancePage.jsx'
import ParentResults from './ParentResultsPage.jsx'
import ParentFees from './ParentFeesPage.jsx'
import ParentNotices from './ParentNoticesPage.jsx'
import ParentDigest from './ParentDigestPage.jsx'


const TABS = [
  { id: 'home', label: 'Home', icon: House, sub: 'A quick look at how your ward is doing.' },
  { id: 'profile', label: 'Ward Profile', icon: User, sub: 'Academic and personal details.' },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck, sub: 'Subject-wise attendance and recent classes.' },
  { id: 'results', label: 'Results', icon: GraduationCap, sub: 'Published marks, semester by semester.' },
  { id: 'fees', label: 'Fees', icon: Wallet, sub: 'Dues, payments and receipts.' },
  { id: 'notices', label: 'Notices', icon: Bell, sub: 'Announcements from the college and department.' },
  { id: 'digest', label: 'Weekly Digest', icon: Sparkles, sub: 'A plain-English summary of the week.' },
]

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'P'

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function ComingSoon({ label }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <p className="font-semibold text-slate-900">{label}</p>
      <p className="mt-1 text-sm text-slate-500">This page will be added in the next step.</p>
    </div>
  )
}

function StatusScreen({ status, onRefresh, onLogout }) {
  const text = {
    pending: {
      title: 'Awaiting approval',
      body: "Your request has been sent to the college administration. You will see your ward's details here once it is approved.",
    },
    rejected: {
      title: 'Request not approved',
      body: 'The college administration did not approve this request. Please contact the college office for help.',
    },
    none: {
      title: 'No ward linked',
      body: 'No ward is linked to this account. Please contact the college office.',
    },
  }[status] || { title: 'Please wait', body: 'Checking your account status.' }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-orange-600">
          <Clock size={22} />
        </div>
        <h2 className="mt-4 text-xl font-semibold text-slate-900">{text.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">{text.body}</p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={onRefresh}
            className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-600"
          >
            Check again
          </button>
          <button
            onClick={onLogout}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Log out
          </button>
        </div>
      </div>
    </div>
  )
}

export default function ParentDashboard({ session, onLogout }) {
  const token = session?.token || session?.access_token
  const parentName = session?.display_name || 'Parent'
  const [tab, setTab] = useState('home')
  const [ward, setWard] = useState(null)
  const [error, setError] = useState('')

  const load = () => {
    setError('')
    parentWard(token)
      .then(setWard)
      .catch((e) => setError(e?.message || 'Could not load your account.'))
  }

  useEffect(load, [token])

  if (error) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-xl bg-red-50 p-4 text-center text-sm text-red-700">
        {error}
        <div className="mt-3">
          <button onClick={load} className="font-medium underline">
            Try again
          </button>
        </div>
      </div>
    )
  }
  if (!ward) return <p className="p-8 text-sm text-slate-500">Loading...</p>
  if (ward.status !== 'approved') {
    return <StatusScreen status={ward.status} onRefresh={load} onLogout={onLogout} />
  }

  const current = TABS.find((t) => t.id === tab)
  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      {/* Sidebar */}
      <aside className="border-b border-slate-200 bg-white md:sticky md:top-0 md:flex md:h-screen md:w-64 md:flex-col md:border-b-0 md:border-r">
        <div className="flex items-center gap-3 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-sm">
            <School size={20} />
          </div>
          <div>
            <p className="text-base font-semibold leading-tight text-slate-900">CampusSync</p>
            <p className="text-xs font-medium uppercase tracking-wider text-orange-600">Parent Portal</p>
          </div>
        </div>

        <p className="hidden px-5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 md:block">
          Menu
        </p>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-y-auto">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id
            return (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`relative flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-orange-50 text-orange-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-2 hidden h-6 w-1 rounded-r bg-orange-500 md:block" />
                )}
                <Icon size={18} />
                {label}
              </button>
            )
          })}
        </nav>

        <div className="hidden border-t border-slate-200 p-4 md:block">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
              {initials(parentName)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">{parentName}</p>
              <p className="text-xs text-slate-500">Parent</p>
            </div>
            <button
              onClick={onLogout}
              title="Log out"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4 md:px-8">
          <div>
            <p className="text-xs text-slate-500">{today}</p>
            <h1 className="text-xl font-semibold text-slate-900">
              {tab === 'home' ? `${greeting()}, ${parentName.split(' ')[0]}` : current.label}
            </h1>
            <p className="text-sm text-slate-500">{current.sub}</p>
          </div>
          <div className="flex items-center gap-3 rounded-full border border-slate-200 bg-slate-50 py-1.5 pl-1.5 pr-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500 text-xs font-semibold text-white">
              {initials(ward.ward.name)}
            </div>
            <div className="leading-tight">
              <p className="text-sm font-medium text-slate-900">{ward.ward.name}</p>
              <p className="text-[11px] text-slate-500">{ward.ward.college_id}</p>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-6xl p-5 md:p-8">
          {tab === 'home' && <ParentHome token={token} goTo={setTab} />}
          {tab === 'profile' && <ParentProfile ward={ward.ward} />}
          {tab === 'attendance' && <ParentAttendance token={token} />}
          {tab === 'results' && <ParentResults token={token} />}
          {tab === 'fees' && <ParentFees token={token} />}
          {tab === 'notices' && <ParentNotices token={token} />}
          {tab === 'digest' && <ComingSoon label={current.label} />}

          <button
            onClick={onLogout}
            className="mt-8 flex items-center gap-2 text-sm font-medium text-slate-500 md:hidden"
          >
            <LogOut size={16} /> Log out
          </button>
        </div>
      </main>
    </div>
  )
}