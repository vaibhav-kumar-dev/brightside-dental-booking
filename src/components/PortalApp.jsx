import { useEffect, useMemo, useState } from 'react'
import { TREATMENTS, DENTISTS, nextDays, freeSlots, dayKey, minutesLabel, hoursFor } from '../data/clinic.js'
import { loadBookings, updateBooking, extraBusy, whenLabel, hoursUntil, downloadIcs, DEMO_PATIENT, resetBookings } from '../lib/bookings.js'
import { url } from '../lib/url.js'

const PAST = [
  ['Check-up and clean', 'Lea Novak', 'June', 'All clear. Small amount of tartar behind the lower front teeth.'],
  ['White filling', 'Dr. Hannah Okoye', 'March', 'Upper right premolar, matched to shade A2.'],
  ['Check-up and clean', 'Lea Novak', 'December last year', 'Recommended an electric toothbrush.']
]

function Reschedule({ booking, all, onDone, onCancel }) {
  const t = TREATMENTS.find((x) => x.id === booking.treatment)
  const extra = useMemo(() => extraBusy(all, booking.id), [all])
  const days = useMemo(() => nextDays(14).filter((d) => hoursFor(d)), [])
  const [day, setDay] = useState(null)
  const slotsFor = (d) => freeSlots(booking.dentist, t, d, extra[`${booking.dentist}:${dayKey(d)}`] || [])
  useEffect(() => { const f = days.find((d) => slotsFor(d).length); if (f) setDay(dayKey(f)) }, [])
  return (
    <div className="mt-4 rounded-xl bg-paper p-4">
      <p className="font-bold">New time with {DENTISTS.find((x) => x.id === booking.dentist).short}</p>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {days.map((d) => { const k = dayKey(d); const n = slotsFor(d).length; return (
          <button key={k} disabled={!n} onClick={() => setDay(k)} className={`grid min-w-[62px] justify-items-center rounded-lg border-2 px-2 py-1 ${day === k ? 'border-teal bg-teal text-white' : n ? 'border-line bg-white' : 'border-transparent text-muted line-through'}`}>
            <span className="text-[12px] font-bold">{d.toLocaleDateString('en-US', { weekday: 'short' })}</span><span className="font-display text-[19px] font-semibold">{d.getDate()}</span>
          </button>) })}
      </div>
      {day && <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">
        {slotsFor(days.find((d) => dayKey(d) === day)).map((m) => <button key={m} data-test="re-slot" onClick={() => onDone(day, m)} className="rounded-lg border-2 border-line bg-white py-1.5 font-display text-[16px] font-semibold hover:border-sun hover:bg-sun">{minutesLabel(m)}</button>)}
      </div>}
      <button className="mt-3 text-[15px] font-bold text-muted underline" onClick={onCancel}>Keep the current time</button>
    </div>
  )
}

export default function PortalApp() {
  const [all, setAll] = useState(null)
  const [moving, setMoving] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [formDone, setFormDone] = useState(false)
  const [form, setForm] = useState({ allergies: '', meds: '', smoker: 'No', anxious: false })
  const [toast, setToast] = useState('')

  useEffect(() => {
    setAll(loadBookings())
    try { setFormDone(localStorage.getItem('brightside-form-done') === '1') } catch (e) { /* ignore */ }
    const on = () => setAll(loadBookings())
    window.addEventListener('brightside-bookings', on)
    return () => window.removeEventListener('brightside-bookings', on)
  }, [])
  const say = (m) => { setToast(m); setTimeout(() => setToast(''), 3000) }
  if (!all) return <div className="min-h-[50vh]" />

  const upcoming = all.filter((b) => b.status === 'booked' && hoursUntil(b) > -1).sort((a, b) => (a.day + String(a.time).padStart(4, '0')).localeCompare(b.day + String(b.time).padStart(4, '0')))
  const newPatient = all.some((b) => b.newPatient && b.status === 'booked')

  return (
    <div className="grid grid-cols-1 gap-8 py-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div>
        <h1 className="text-[40px] font-semibold">My visits</h1>
        <p className="mt-1 text-ink-2">Signed in as <b>{DEMO_PATIENT.name}</b>, a demo patient. Appointments you book on this site appear here.</p>

        <h2 className="mt-8 text-[24px] font-semibold">Coming up</h2>
        <div className="mt-3 grid grid-cols-1 gap-3">
          {upcoming.map((b) => {
            const t = TREATMENTS.find((x) => x.id === b.treatment)
            const d = DENTISTS.find((x) => x.id === b.dentist)
            const hrs = hoursUntil(b)
            return (
              <article key={b.id} className="card p-5" data-test={`visit-${b.id}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-sun text-center leading-none text-sun-ink">
                      <span><span className="block text-[12px] font-bold">{new Date(b.day + 'T12:00').toLocaleDateString('en-US', { month: 'short' })}</span><span className="font-display text-[24px] font-semibold">{new Date(b.day + 'T12:00').getDate()}</span></span>
                    </span>
                    <div>
                      <p className="text-[18px] font-bold">{t.name}</p>
                      <p className="text-ink-2">{whenLabel(b)}, with {d.name}</p>
                      <p className="text-[14px] text-muted">Ref {b.id}{b.source === 'online' ? ', booked online' : ''}</p>
                    </div>
                  </div>
                  <span className="chip">{hrs < 24 ? 'Tomorrow or sooner' : `In ${Math.round(hrs / 24)} days`}</span>
                </div>
                {moving === b.id ? (
                  <Reschedule booking={b} all={all} onCancel={() => setMoving(null)} onDone={(day, time) => { updateBooking(b.id, { day, time }); setAll(loadBookings()); setMoving(null); say('Moved. A new confirmation is on its way (demo).') }} />
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button className="btn btn-sm" onClick={() => downloadIcs(b)}>Add to calendar</button>
                    <button className="btn btn-sm" disabled={hrs < 24} onClick={() => setMoving(b.id)} data-test="move">Move</button>
                    <button className="btn btn-sm" disabled={hrs < 24} onClick={() => { updateBooking(b.id, { status: 'cancelled' }); setAll(loadBookings()); say('Cancelled. The slot is free for someone else now.') }}>Cancel</button>
                    {hrs < 24 && <span className="self-center text-[14px] text-muted">Less than 24 hours to go. Call us to change it.</span>}
                  </div>
                )}
              </article>
            )
          })}
          {!upcoming.length && <p className="card p-5 text-ink-2">No visits booked. <a href={url('book/')}>Book an appointment</a>.</p>}
        </div>

        <h2 className="mt-10 text-[24px] font-semibold">Past visits</h2>
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {PAST.map(([t, who, when, note]) => (
            <li key={t + when} className="py-3"><p><b>{t}</b> with {who}, {when}</p><p className="text-[15px] text-muted">{note}</p></li>
          ))}
        </ul>
      </div>

      <aside className="grid content-start gap-5">
        <section className={`card p-5 ${!formDone && newPatient ? 'border-sun ring-2 ring-sun' : ''}`}>
          <div className="flex items-center justify-between gap-3"><h2 className="text-[20px] font-semibold">Medical history form</h2><span className={`chip ${formDone ? '' : 'bg-sun text-sun-ink'}`}>{formDone ? 'Done' : 'To do'}</span></div>
          {formDone ? <p className="mt-2 text-ink-2">Thanks. Your dentist will read this before your visit.</p> : !formOpen ? (
            <><p className="mt-2 text-ink-2">Two minutes, so your first visit is spent on your teeth, not paperwork.</p><button className="btn btn-teal btn-sm mt-3" onClick={() => setFormOpen(true)} data-test="open-form">Fill it in now</button></>
          ) : (
            <form className="mt-3 grid grid-cols-1 gap-3" onSubmit={(e) => { e.preventDefault(); setFormDone(true); setFormOpen(false); try { localStorage.setItem('brightside-form-done', '1') } catch (er) { /* ignore */ } say('Form saved (demo).') }}>
              <label className="field"><span>Allergies</span><input className="input" value={form.allergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} placeholder="None, or list them" /></label>
              <label className="field"><span>Medicines you take</span><input className="input" value={form.meds} onChange={(e) => setForm({ ...form, meds: e.target.value })} placeholder="None, or list them" /></label>
              <label className="field"><span>Do you smoke or vape?</span><select className="input" value={form.smoker} onChange={(e) => setForm({ ...form, smoker: e.target.value })}><option>No</option><option>Yes</option><option>Used to</option></select></label>
              <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-[#176b5b]" checked={form.anxious} onChange={(e) => setForm({ ...form, anxious: e.target.checked })} /> I get nervous at the dentist</label>
              <button className="btn btn-teal btn-sm" type="submit" data-test="save-form">Save form</button>
              <p className="text-[13px] text-muted">Demo only. Nothing leaves your browser.</p>
            </form>
          )}
        </section>

        <section className="card p-5">
          <h2 className="text-[20px] font-semibold">Your treatment plan</h2>
          <p className="mt-1 text-[15px] text-muted">From Dr. Okoye, written after your June check-up</p>
          <table className="mt-3 w-full text-[15.5px]">
            <tbody>
              <tr className="border-b border-line"><td className="py-2">Ceramic crown, lower left molar</td><td className="py-2 text-right font-bold">$890</td></tr>
              <tr className="border-b border-line"><td className="py-2">Membership discount, 10%</td><td className="py-2 text-right font-bold text-teal">-$89</td></tr>
              <tr><td className="py-2 font-bold">You pay</td><td className="py-2 text-right font-display text-[22px] font-semibold">$801</td></tr>
            </tbody>
          </table>
          <p className="mt-2 text-[14px] text-muted">Or 6 monthly payments of $133.50, no interest. Two visits, two weeks apart.</p>
          <a className="btn btn-sm mt-3" href={url('book/?t=checkup&d=okoye')}>Book the first visit</a>
        </section>
        <button className="justify-self-start text-[14px] font-bold text-muted underline" onClick={() => { setAll(resetBookings()); try { localStorage.removeItem('brightside-form-done') } catch (e) { /* ignore */ } setFormDone(false); say('Demo data reset.') }}>Reset demo data</button>
      </aside>
      {toast && <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-ink px-5 py-3 font-bold text-white shadow-xl">{toast}</div>}
    </div>
  )
}
