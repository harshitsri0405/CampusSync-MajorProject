import { BadgeCheck, BookOpen, Building2, CalendarDays, Hash, Layers, User } from 'lucide-react'

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm'

function Field({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-orange-600 shadow-sm ring-1 ring-slate-200">
        <Icon size={17} />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">
          {value || <span className="font-normal text-slate-400">Not available</span>}
        </p>
      </div>
    </div>
  )
}

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'S'

export default function ParentProfile({ ward }) {
  return (
    <div className="space-y-6">
      <div className={`${card} flex flex-wrap items-center gap-5 p-6`}>
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 text-2xl font-semibold text-white shadow-sm">
          {initials(ward.name)}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-2xl font-semibold text-slate-900">{ward.name}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {[ward.course, ward.semester ? `Semester ${ward.semester}` : null]
              .filter(Boolean)
              .join(' · ') || 'Student'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
          <BadgeCheck size={15} /> Verified by college
        </span>
      </div>

      <div className={`${card} p-6`}>
        <h3 className="font-semibold text-slate-900">Academic details</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field icon={User} label="Student name" value={ward.name} />
          <Field icon={Hash} label="College ID" value={ward.college_id} />
          <Field icon={BookOpen} label="Course" value={ward.course} />
          <Field icon={Building2} label="Department" value={ward.department} />
          <Field icon={Layers} label="Current semester" value={ward.semester ? `Semester ${ward.semester}` : ''} />
          <Field icon={CalendarDays} label="Admission year" value={ward.admission_year} />
        </div>
        <p className="mt-5 text-xs text-slate-500">
          These details come from the college record and cannot be edited here. To correct anything,
          please contact the college office.
        </p>
      </div>
    </div>
  )
}