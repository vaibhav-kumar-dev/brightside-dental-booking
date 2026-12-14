import { useEffect, useMemo, useState } from 'react'
import { TREATMENTS, DENTISTS, nextDays, freeSlots, dayKey, minutesLabel, hoursFor } from '../data/clinic.js'
import { loadBookings, addBooking, extraBusy, whenLabel, downloadIcs } from '../lib/bookings.js'
import { url } from '../lib/url.js'

const STEPS = ['Treatment', 'Who', 'Time', 'Your details']
const money = (n) => (n === 0 ? 'Free' : `$${n}`)
const GROUPS = ['Routine care', 'Urgent', 'Treatment', 'Cosmetic']

export default function BookingApp() {
  const [ready, setReady] = useState(false)
  const [step, setStep] = useState(0)
  const [tId, setTId] = useState(null)
  const [dId, setDId] = useState('any')
  const [lockedDentist, setLockedDentist] = useState(null)
  const [day, setDay] = useState(null)
  const [pick, setPick] = useState(null) // { time, dentist }
  const [bookings, setBookings] = useState([])
  const [done, setDone] = useState(null)
  const [f, setF] = useState({ name: '', email: '', phone: '', newPatient: true, plan: 'Self-pay', notes: '', sms: true, email_r: true, agree: false })
  const [tried, setTried] = useState(false)

  useEffect(() => {
    const list = loadBookings()
    setBookings(list)
    const q = new URLSearchParams(location.search)
    const t = TREATMENTS.find((x) => x.id === q.get('t'))
    const d = DENTISTS.find((x) => x.id === q.get('d'))
    if (d) { setDId(d.id); setLockedDentist(d.id) }
    if (t) {
      setTId(t.id)
      if (d && q.get('day') && q.get('time')) {
        const dayObj = new Date(q.get('day') + 'T12:00:00')
        const time = Number(q.get('time'))
        const ok = freeSlots(d.id, t, dayObj, extraBusy(list)[`${d.id}:${q.get('day')}`] || []).includes(time)
        if (ok) { setDay(q.get('day')); setPick({ time, dentist: d.id }); setStep(3) } else { setDay(q.get('day')); setStep(2) }
      } else setStep(d ? 2 : 1)
    }
    setReady(true)
  }, [])

  const t = TREATMENTS.find((x) => x.id === tId)
  const extra = useMemo(() => extraBusy(bookings), [bookings])
  const who = t ? (dId === 'any' ? t.who : [dId]) : []
  const days = useMemo(() => nextDays(14).filter((d) => hoursFor(d)), [])

  const slotsFor = (d) => {
    if (!t) return []
    const all = []
    who.forEach((id) => freeSlots(id, t, d, extra[`${id}:${dayKey(d)}`] || []).forEach((time) => all.push({ time, dentist: id })))
    const byTime = new Map()
    all.sort((a, b) => a.time - b.time).forEach((s) => { if (!byTime.has(s.time)) byTime.set(s.time, s) })
    return [...byTime.values()]
  }
  const dayCounts = useMemo(() => Object.fromEntries(days.map((d) => [dayKey(d), slotsFor(d).length])), [tId, dId, extra])
  useEffect(() => {
    if (step === 2 && (!day || !dayCounts[day])) {
      const first = days.find((d) => dayCounts[dayKey(d)] > 0)
      if (first) setDay(dayKey(first))
    }
  }, [step, dayCounts])

  const nextFree = (id) => {
    for (const d of days) {
      const s = freeSlots(id, t, d, extra[`${id}:${dayKey(d)}`] || [])
      if (s.length) return { d, time: s[0] }
    }
    return null
  }

  const errors = {
    name: f.name.trim().length < 2 ? 'Add your full name.' : '',
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email) ? '' : 'Add an email address so we can send the confirmation.',
    phone: f.phone.replace(/\D/g, '').length >= 7 ? '' : 'Add a phone number for appointment reminders.',
    agree: f.agree ? '' : 'Please confirm you have read the cancellation policy.'
  }
  const valid = !Object.values(errors).some(Boolean)

  function confirm(e) {
    e.preventDefault()
    setTried(true)
    if (!valid) return
    const b = addBooking({ treatment: t.id, dentist: pick.dentist, day, time: pick.time, name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), newPatient: f.newPatient, plan: f.plan, notes: f.notes.trim(), reminders: [f.sms && 'sms', f.email_r && 'email'].filter(Boolean) })
    setBookings(loadBookings())
    setDone(b)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (!ready) return <div className="min-h-[60vh]" />

  if (done) {
    const d = DENTISTS.find((x) => x.id === done.dentist)
    const gcal = (() => {
      const [y, m, dd] = done.day.split('-')
      const s = `${y}${m}${dd}T${String(Math.floor(done.time / 60)).padStart(2, '0')}${String(done.time % 60).padStart(2, '0')}00`
      const e2 = done.time + t.minutes
      const e = `${y}${m}${dd}T${String(Math.floor(e2 / 60)).padStart(2, '0')}${String(e2 % 60).padStart(2, '0')}00`
      return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(t.name + ' at Brightside Dental')}&dates=${s}/${e}`
    })()
    return (
      <div className="mx-auto max-w-[640px] py-10" data-test="booking-done">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-sun text-[30px]" aria-hidden="true">✓</div>
        <h1 className="mt-5 text-[40px] font-semibold">You are booked in, {done.name.split(' ')[0]}.</h1>
        <p className="mt-3 text-[19px] text-ink-2">{t.name} with {d.name}, {whenLabel(done)}. Reference <b>{done.id}</b>.</p>
        <div className="card mt-6 grid gap-2 p-5 text-[16px]">
          <p><b>Where:</b> 212 Orchard Street, Alder Vale. Free parking behind the building.</p>
          <p><b>Reminders:</b> {done.reminders.length ? `by ${done.reminders.join(' and ').replace('sms', 'text message')}, 24 hours before` : 'none'}.</p>
          {done.newPatient && <p><b>Before you come:</b> fill in the 2 minute medical history form in My visits.</p>}
          <p className="text-muted">Demo booking. It is saved in this browser only, and no message is sent.</p>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button className="btn btn-teal" onClick={() => downloadIcs(done)}>Add to calendar (.ics)</button>
          <a className="btn" href={gcal} target="_blank" rel="noopener">Google Calendar</a>
          <a className="btn" href={url('portal/')} data-test="go-portal">Manage in My visits</a>
        </div>
      </div>
    )
  }

  const dentist = pick ? DENTISTS.find((x) => x.id === pick.dentist) : dId !== 'any' ? DENTISTS.find((x) => x.id === dId) : null
  const visibleT = lockedDentist ? TREATMENTS.filter((x) => x.who.includes(lockedDentist)) : TREATMENTS

  return (
    <div className="grid gap-8 py-8 lg:grid-cols-[1fr_340px]">
      <div>
        <h1 className="text-[40px] font-semibold">Book an appointment</h1>
        <ol className="mt-5 flex flex-wrap gap-2" aria-label="Booking steps">
          {STEPS.map((s, i) => (
            <li key={s}>
              <button type="button" disabled={i > step || (i > 0 && !t)} onClick={() => setStep(i)}
                className={`flex items-center gap-2 rounded-full border-2 px-3 py-1 text-[15px] font-bold ${i === step ? 'border-teal bg-mint text-teal-ink' : i < step ? 'border-line bg-white text-ink' : 'border-line bg-white text-muted'}`}>
                <span className={`grid h-6 w-6 place-items-center rounded-full text-[13px] ${i < step ? 'bg-teal text-white' : 'bg-paper'}`}>{i < step ? '✓' : i + 1}</span>{s}
              </button>
            </li>
          ))}
        </ol>

        {step === 0 && (
          <section className="mt-8" aria-label="Choose a treatment">
            <h2 className="text-[26px] font-semibold">What do you need?</h2>
            {lockedDentist && <p className="mt-1 text-muted">Showing what {DENTISTS.find((x) => x.id === lockedDentist).name} offers. <button className="font-bold text-teal underline" onClick={() => { setLockedDentist(null); setDId('any') }}>Show everything</button></p>}
            {GROUPS.map((g) => visibleT.some((x) => x.group === g) && (
              <div key={g} className="mt-5">
                <h3 className="text-[17px] font-semibold text-muted">{g}</h3>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {visibleT.filter((x) => x.group === g).map((x) => (
                    <button key={x.id} type="button" data-test={`treat-${x.id}`} onClick={() => { setTId(x.id); setPick(null); if (dId !== 'any' && !x.who.includes(dId)) setDId('any'); setStep(lockedDentist ? 2 : 1) }}
                      className={`rounded-xl border-2 p-4 text-left transition-colors hover:border-teal ${tId === x.id ? 'border-teal bg-mint' : 'border-line bg-white'}`}>
                      <span className="flex items-baseline justify-between gap-3"><b className="text-[17px]">{x.name}</b><span className="font-display text-[18px] font-semibold">{money(x.price)}</span></span>
                      <span className="mt-1 block text-[15px] text-muted">{x.minutes} min. {x.blurb}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}

        {step === 1 && t && (
          <section className="mt-8" aria-label="Choose who you see">
            <h2 className="text-[26px] font-semibold">Who would you like to see?</h2>
            <div className="mt-4 grid gap-2">
              <button type="button" data-test="who-any" onClick={() => { setDId('any'); setPick(null); setStep(2) }}
                className={`flex items-center gap-4 rounded-xl border-2 p-4 text-left hover:border-teal ${dId === 'any' ? 'border-teal bg-mint' : 'border-line bg-white'}`}>
                <span className="grid h-12 w-12 place-items-center rounded-full bg-sun text-[22px]" aria-hidden="true">★</span>
                <span><b className="block text-[17px]">First available</b><span className="text-[15px] text-muted">Any of our {t.who.length > 1 ? `${t.who.length} clinicians` : 'team'} who do this treatment</span></span>
              </button>
              {t.who.map((id) => {
                const d = DENTISTS.find((x) => x.id === id)
                const nf = nextFree(id)
                return (
                  <button key={id} type="button" data-test={`who-${id}`} onClick={() => { setDId(id); setPick(null); setStep(2) }}
                    className={`flex items-center gap-4 rounded-xl border-2 p-4 text-left hover:border-teal ${dId === id ? 'border-teal bg-mint' : 'border-line bg-white'}`}>
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full font-display text-[18px] font-semibold text-white" style={{ background: d.color }}>{d.name.replace('Dr. ', '').split(' ').map((x) => x[0]).join('')}</span>
                    <span className="grow"><b className="block text-[17px]">{d.name}</b><span className="text-[15px] text-muted">{d.role}</span></span>
                    {nf && <span className="text-right text-[14px] text-muted">Next free<b className="block font-display text-[16px] font-semibold text-ink">{nf.d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}, {minutesLabel(nf.time)}</b></span>}
                  </button>
                )
              })}
            </div>
          </section>
        )}

        {step === 2 && t && (
          <section className="mt-8" aria-label="Choose a time">
            <h2 className="text-[26px] font-semibold">Pick a time</h2>
            <div className="mt-4 flex gap-2 overflow-x-auto pb-2" role="listbox" aria-label="Day">
              {days.map((d) => {
                const k = dayKey(d)
                const n = dayCounts[k]
                return (
                  <button key={k} role="option" aria-selected={day === k} disabled={!n} onClick={() => { setDay(k); setPick(null) }} data-test={`day-${k}`}
                    className={`grid min-w-[72px] justify-items-center rounded-xl border-2 px-2 py-2 ${day === k ? 'border-teal bg-teal text-white' : n ? 'border-line bg-white hover:border-teal' : 'border-transparent bg-paper text-muted line-through'}`}>
                    <span className="text-[13px] font-bold">{d.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                    <span className="font-display text-[22px] font-semibold leading-tight">{d.getDate()}</span>
                    <span className={`text-[12px] ${day === k ? 'text-white/80' : 'text-muted'}`}>{n ? `${n} free` : 'Full'}</span>
                  </button>
                )
              })}
            </div>
            {day && (() => {
              const d = days.find((x) => dayKey(x) === day)
              const slots = slotsFor(d)
              const parts = [['Morning', (m) => m < 720], ['Afternoon', (m) => m >= 720 && m < 1020], ['Evening', (m) => m >= 1020]]
              return (
                <div className="mt-4 grid gap-5">
                  {parts.map(([label, test]) => {
                    const s = slots.filter((x) => test(x.time))
                    if (!s.length) return null
                    return (
                      <div key={label}>
                        <h3 className="text-[16px] font-semibold text-muted">{label}</h3>
                        <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                          {s.map((x) => (
                            <button key={x.time} type="button" data-test="slot" onClick={() => { setPick(x); setStep(3) }}
                              className={`rounded-lg border-2 py-2 font-display text-[17px] font-semibold ${pick?.time === x.time ? 'border-teal bg-teal text-white' : 'border-line bg-white hover:border-sun hover:bg-sun'}`}>{minutesLabel(x.time)}</button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                  {dId === 'any' && <p className="text-[14px] text-muted">Showing times with any clinician who does {t.name.toLowerCase()}. You see who it is before you confirm.</p>}
                </div>
              )
            })()}
          </section>
        )}

        {step === 3 && t && pick && (
          <form className="mt-8 grid max-w-[640px] gap-5" onSubmit={confirm} noValidate aria-label="Your details">
            <h2 className="text-[26px] font-semibold">Your details</h2>
            <div className="flex gap-2" role="radiogroup" aria-label="Have you been here before?">
              {[[true, 'New patient'], [false, 'I have been here before']].map(([v, l]) => (
                <button key={l} type="button" role="radio" aria-checked={f.newPatient === v} onClick={() => setF({ ...f, newPatient: v })}
                  className={`rounded-full border-2 px-4 py-1.5 font-bold ${f.newPatient === v ? 'border-teal bg-mint text-teal-ink' : 'border-line bg-white'}`}>{l}</button>
              ))}
            </div>
            <label className="field"><span>Full name</span><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" data-test="f-name" />{tried && errors.name && <small className="font-bold text-rose">{errors.name}</small>}</label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="field"><span>Email</span><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" data-test="f-email" />{tried && errors.email && <small className="font-bold text-rose">{errors.email}</small>}</label>
              <label className="field"><span>Mobile</span><input className="input" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" data-test="f-phone" />{tried && errors.phone && <small className="font-bold text-rose">{errors.phone}</small>}</label>
            </div>
            <label className="field"><span>How will you pay?</span>
              <select className="input" value={f.plan} onChange={(e) => setF({ ...f, plan: e.target.value })}>
                <option>Self-pay</option><option>Membership plan</option><option>Dental insurance (PPO)</option><option>Dental insurance (HMO)</option>
              </select>
            </label>
            <label className="field"><span>Anything we should know? <span className="font-normal text-muted">Optional</span></span><textarea className="input min-h-[90px]" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="For example: nervous patient, wheelchair user, pain on the lower left" /></label>
            <fieldset className="grid gap-2">
              <legend className="mb-1 text-[15px] font-bold">Reminders, 24 hours before</legend>
              <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-[#176b5b]" checked={f.sms} onChange={(e) => setF({ ...f, sms: e.target.checked })} /> Text message</label>
              <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-[#176b5b]" checked={f.email_r} onChange={(e) => setF({ ...f, email_r: e.target.checked })} /> Email</label>
            </fieldset>
            <label className="flex items-start gap-2 rounded-xl bg-mint p-4"><input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#176b5b]" checked={f.agree} onChange={(e) => setF({ ...f, agree: e.target.checked })} data-test="f-agree" />
              <span>I can move or cancel this appointment for free up to 24 hours before. Later than that, a $30 fee may apply.{tried && errors.agree && <b className="mt-1 block text-rose">{errors.agree}</b>}</span></label>
            <button className="btn btn-sun w-full sm:w-auto" type="submit" data-test="confirm-booking">Confirm booking</button>
            <p className="text-[14px] text-muted">Demo form. Details stay in your browser and nothing is sent.</p>
          </form>
        )}
      </div>

      <aside className="lg:pt-[118px]">
        <div className="card sticky top-[96px] grid gap-4 p-5">
          <h2 className="text-[20px] font-semibold">Your appointment</h2>
          <dl className="grid gap-3 text-[16px]">
            <div><dt className="text-[14px] text-muted">Treatment</dt><dd className="font-bold">{t ? `${t.name}, ${t.minutes} min` : 'Not chosen yet'}</dd></div>
            <div><dt className="text-[14px] text-muted">With</dt><dd className="font-bold">{dentist ? dentist.name : 'First available'}</dd></div>
            <div><dt className="text-[14px] text-muted">When</dt><dd className="font-bold">{pick && day ? whenLabel({ day, time: pick.time }) : 'Not chosen yet'}</dd></div>
            <div><dt className="text-[14px] text-muted">Price</dt><dd className="font-display text-[24px] font-semibold">{t ? money(t.price) : '-'}</dd></div>
          </dl>
          <p className="border-t border-line pt-3 text-[14px] text-muted">Pay after your visit. Free changes up to 24 hours before.</p>
        </div>
      </aside>
    </div>
  )
}
