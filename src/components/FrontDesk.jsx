import { useEffect, useMemo, useState } from 'react'
import { TREATMENTS, DENTISTS, nextDays, seededBusy, dayKey, minutesLabel, hoursFor, SLOT } from '../data/clinic.js'
import { loadBookings, updateBooking } from '../lib/bookings.js'

const FIRST = ['Amara', 'Ben', 'Chloe', 'Dev', 'Elena', 'Femi', 'Grace', 'Hugo', 'Isla', 'Jonah', 'Keiko', 'Liam', 'Maya', 'Noor', 'Owen', 'Priya', 'Quinn', 'Rosa', 'Sami', 'Theo', 'Uma', 'Victor', 'Wren', 'Yusuf', 'Zara']
const LAST = 'ABCDEFGHJKLMNPRSTVW'
const ROW = 17 // px per 15 minutes
const STATUS = [['arrived', 'Arrived'], ['chair', 'In the chair'], ['done', 'Done'], ['noshow', 'No-show']]

function fakeName(seed) {
  return `${FIRST[seed % FIRST.length]} ${LAST[(seed * 7) % LAST.length]}.`
}
function guessTreatment(len, seed) {
  if (len <= 30) return ['hygiene', 'kids', 'emergency'][seed % 3]
  if (len <= 45) return ['checkup', 'filling', 'checkup'][seed % 3]
  return 'implant'
}

export default function FrontDesk() {
  const days = useMemo(() => nextDays(10).filter((d) => hoursFor(d)).slice(0, 6), [])
  const [day, setDay] = useState(dayKey(days[0]))
  const [online, setOnline] = useState([])
  const [status, setStatus] = useState({})
  const [sel, setSel] = useState(null)
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    setOnline(loadBookings())
    try { setStatus(JSON.parse(localStorage.getItem('brightside-desk-status') || '{}')) } catch (e) { /* ignore */ }
    const id = setInterval(() => setNow(new Date()), 30000)
    const on = () => setOnline(loadBookings())
    window.addEventListener('brightside-bookings', on)
    return () => { clearInterval(id); window.removeEventListener('brightside-bookings', on) }
  }, [])
  const setStat = (key, v) => {
    const next = { ...status, [key]: v }
    setStatus(next)
    try { localStorage.setItem('brightside-desk-status', JSON.stringify(next)) } catch (e) { /* ignore */ }
  }

  const d = days.find((x) => dayKey(x) === day)
  const h = hoursFor(d)
  const team = DENTISTS.filter((x) => x.days.includes(d.getDay()))
  const blocks = useMemo(() => {
    const out = []
    team.forEach((den, di) => {
      seededBusy(den.id, d).forEach((b, i) => {
        if (b.kind === 'lunch') { out.push({ key: `${den.id}-${day}-l${i}`, dentist: den.id, start: b.start, end: b.end, lunch: true }); return }
        const seed = b.start + di * 13 + d.getDate() * 7
        out.push({ key: `${den.id}-${day}-${b.start}`, dentist: den.id, start: b.start, end: b.end, name: fakeName(seed), treatment: guessTreatment(b.end - b.start, seed), source: 'diary' })
      })
    })
    online.filter((b) => b.day === day && b.status === 'booked').forEach((b) => {
      const t = TREATMENTS.find((x) => x.id === b.treatment)
      out.push({ key: b.id, id: b.id, dentist: b.dentist, start: b.time, end: b.time + t.minutes, name: b.name, treatment: b.treatment, source: b.source, newPatient: b.newPatient, notes: b.notes, phone: b.phone })
    })
    return out
  }, [day, online])

  const appts = blocks.filter((b) => !b.lunch)
  // Unbooked minutes left across the team today (whole day for future dates).
  const freeMinutes = team.reduce((s, den) => {
    const from = day === dayKey(now) ? Math.max(h.open, now.getHours() * 60 + now.getMinutes()) : h.open
    const busy = blocks.filter((b) => b.dentist === den.id && b.end > from).reduce((x, b) => x + (b.end - Math.max(b.start, from)), 0)
    return s + Math.max(0, h.close - from - busy)
  }, 0)
  const onlineCount = appts.filter((b) => b.source === 'online').length
  const isToday = day === dayKey(now)
  const nowM = now.getHours() * 60 + now.getMinutes()
  const rows = []
  for (let m = h.open; m < h.close; m += 60) rows.push(m)
  const selected = sel && blocks.find((b) => b.key === sel)

  return (
    <div className="py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[40px] font-semibold">Front desk</h1>
          <p className="mt-1 text-ink-2">The day's diary for every clinician. Online bookings land here straight away. Names are made up.</p>
        </div>
        <div className="flex gap-2 overflow-x-auto" role="tablist" aria-label="Day">
          {days.map((x) => (
            <button key={dayKey(x)} role="tab" aria-selected={day === dayKey(x)} onClick={() => { setDay(dayKey(x)); setSel(null) }} data-test={`desk-day-${dayKey(x)}`}
              className={`grid min-w-[64px] justify-items-center rounded-xl border-2 px-2 py-1.5 ${day === dayKey(x) ? 'border-teal bg-teal text-white' : 'border-line bg-white'}`}>
              <span className="text-[12px] font-bold">{dayKey(x) === dayKey(now) ? 'Today' : x.toLocaleDateString('en-US', { weekday: 'short' })}</span>
              <span className="font-display text-[20px] font-semibold leading-tight">{x.getDate()}</span>
            </button>
          ))}
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-white md:grid-cols-4">
        {[['Appointments', appts.length], ['Booked online', onlineCount], ['Free time left', `${Math.round(freeMinutes / 60 * 10) / 10} h`], ['Checked in', appts.filter((b) => ['arrived', 'chair', 'done'].includes(status[b.key])).length]].map(([k, v]) => (
          <div key={k} className="border-line p-4 [&:not(:first-child)]:border-l"><dt className="text-[14px] text-muted">{k}</dt><dd className="font-display text-[30px] font-semibold">{v}</dd></div>
        ))}
      </dl>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="card overflow-x-auto">
          <div className="grid min-w-[640px]" style={{ gridTemplateColumns: `56px repeat(${team.length}, minmax(150px, 1fr))` }}>
            <div className="sticky top-0 border-b border-line bg-white" />
            {team.map((den) => (
              <div key={den.id} className="flex items-center gap-2 border-b border-l border-line bg-white px-3 py-2">
                <span className="h-3 w-3 rounded-full" style={{ background: den.color }} /><b className="text-[15px]">{den.short}</b>
              </div>
            ))}
            <div className="relative" style={{ height: ((h.close - h.open) / SLOT) * ROW }}>
              {rows.map((m) => <span key={m} className="absolute right-2 -translate-y-2 font-display text-[12.5px] text-muted" style={{ top: ((m - h.open) / SLOT) * ROW }}>{minutesLabel(m)}</span>)}
            </div>
            {team.map((den) => (
              <div key={den.id} className="relative border-l border-line" style={{ height: ((h.close - h.open) / SLOT) * ROW, backgroundImage: `repeating-linear-gradient(180deg, transparent 0 ${ROW * 4 - 1}px, #e3ece8 ${ROW * 4 - 1}px ${ROW * 4}px)` }}>
                {blocks.filter((b) => b.dentist === den.id).map((b) => {
                  const top = ((b.start - h.open) / SLOT) * ROW
                  const height = ((b.end - b.start) / SLOT) * ROW - 2
                  if (b.lunch) return <div key={b.key} className="absolute inset-x-1 grid place-items-center rounded-md text-[12px] text-muted" style={{ top, height, background: 'repeating-linear-gradient(135deg,#eef3f1 0 5px,#e4ece8 5px 10px)' }}>Lunch</div>
                  const st = status[b.key]
                  const t = TREATMENTS.find((x) => x.id === b.treatment)
                  const online = b.source === 'online'
                  return (
                    <button key={b.key} onClick={() => setSel(b.key)} data-test={online ? 'desk-online' : 'desk-appt'}
                      className={`absolute inset-x-1 overflow-hidden rounded-md border-l-4 px-2 py-0.5 text-left text-[12.5px] leading-tight ${sel === b.key ? 'ring-2 ring-ink' : ''} ${st === 'noshow' ? 'opacity-50 line-through' : ''}`}
                      style={{ top, height, borderColor: den.color, background: online ? '#ffe7a3' : st === 'done' ? '#eef3f1' : `${den.color}1a` }}>
                      <b className="block truncate">{b.name}{online && ' (online)'}</b>
                      {height > 30 && <span className="block truncate text-ink-2">{t.name}</span>}
                      {st && st !== 'noshow' && height > 44 && <span className="block truncate font-bold text-teal-ink">{STATUS.find((s) => s[0] === st)[1]}</span>}
                    </button>
                  )
                })}
                {isToday && nowM > h.open && nowM < h.close && <div className="pointer-events-none absolute inset-x-0 h-0.5 bg-rose" style={{ top: ((nowM - h.open) / SLOT) * ROW }} aria-hidden="true" />}
              </div>
            ))}
          </div>
        </div>

        <aside className="card self-start p-5 xl:sticky xl:top-[96px]">
          {selected ? (
            <div className="grid gap-3">
              <p className="text-[14px] text-muted">{minutesLabel(selected.start)} to {minutesLabel(selected.end)}, {DENTISTS.find((x) => x.id === selected.dentist).name}</p>
              <h2 className="text-[24px] font-semibold">{selected.name}</h2>
              <p><span className="chip">{TREATMENTS.find((x) => x.id === selected.treatment).name}</span> {selected.source === 'online' && <span className="chip bg-sun text-sun-ink">Booked online</span>}</p>
              {selected.newPatient && <p className="text-[15px]"><b>New patient.</b> Medical history form sent.</p>}
              {selected.notes && <p className="rounded-lg bg-paper p-3 text-[15px]">“{selected.notes}”</p>}
              <div className="grid grid-cols-2 gap-2">
                {STATUS.map(([k, l]) => (
                  <button key={k} onClick={() => setStat(selected.key, status[selected.key] === k ? null : k)} data-test={`status-${k}`}
                    className={`rounded-lg border-2 px-2 py-2 text-[15px] font-bold ${status[selected.key] === k ? (k === 'noshow' ? 'border-rose bg-rose-soft text-rose' : 'border-teal bg-teal text-white') : 'border-line bg-white'}`}>{l}</button>
                ))}
              </div>
              {selected.id && <button className="text-left text-[14px] font-bold text-rose underline" onClick={() => { updateBooking(selected.id, { status: 'cancelled' }); setOnline(loadBookings()); setSel(null) }}>Cancel this online booking</button>}
            </div>
          ) : (
            <div>
              <h2 className="text-[22px] font-semibold">Pick an appointment</h2>
              <p className="mt-2 text-ink-2">Click any block in the diary to check a patient in, mark them in the chair or done, or record a no-show.</p>
              <p className="mt-3 text-[15px]"><span className="mr-2 inline-block h-3 w-6 rounded bg-[#ffe7a3] align-middle" />Booked online through the website</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
