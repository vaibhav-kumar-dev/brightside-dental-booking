import { useEffect, useState } from 'react'
import { TREATMENTS, DENTISTS, nextDays, freeSlots, dayKey, minutesLabel, firstAvailable } from '../data/clinic.js'
import { loadBookings, extraBusy } from '../lib/bookings.js'
import { url } from '../lib/url.js'

// "This week's free slots" card on the home page. Worked out live in the browser, so it is always current.
export default function NextSlots() {
  const [data, setData] = useState(null)
  useEffect(() => {
    const extra = extraBusy(loadBookings())
    const t = TREATMENTS.find((x) => x.id === 'checkup')
    const days = nextDays(10).filter((d) => d.getDay() !== 0).slice(0, 5).map((d) => {
      const slots = []
      t.who.forEach((id) => freeSlots(id, t, d, extra[`${id}:${dayKey(d)}`] || []).forEach((time) => slots.push({ time, dentist: id })))
      slots.sort((a, b) => a.time - b.time)
      const picks = []
      for (const s of slots) { if (!picks.length || s.time - picks[picks.length - 1].time >= 90) picks.push(s); if (picks.length === 3) break }
      return { d, picks, count: slots.length }
    })
    const em = TREATMENTS.find((x) => x.id === 'emergency')
    setData({ days, emergency: firstAvailable(em, em.who, extra) })
  }, [])

  if (!data) return <div className="card h-[318px] animate-pulse bg-white/60" aria-busy="true" />
  const today = dayKey(new Date())
  return (
    <div className="card overflow-hidden shadow-[0_18px_50px_-24px_rgba(16,48,47,.35)]">
      <div className="flex items-baseline justify-between gap-3 border-b border-line px-5 pb-3 pt-4">
        <h2 className="text-[22px] font-semibold">Free check-up slots</h2>
        <span className="text-[14px] text-muted">45 min, $95</span>
      </div>
      <div className="grid grid-cols-5 divide-x divide-line">
        {data.days.map(({ d, picks, count }) => (
          <div key={dayKey(d)} className="flex flex-col items-center gap-2 px-1.5 py-3">
            <div className="text-center leading-tight">
              <div className="text-[14px] font-bold text-muted">{dayKey(d) === today ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' })}</div>
              <div className="font-display text-[22px] font-semibold">{d.getDate()}</div>
            </div>
            {picks.map((p) => (
              <a key={p.time + p.dentist} data-test="hero-slot" href={url(`book/?t=checkup&d=${p.dentist}&day=${dayKey(d)}&time=${p.time}`)}
                className="w-full rounded-lg bg-sun px-1 py-1.5 text-center font-display text-[16px] font-semibold text-sun-ink no-underline hover:bg-[#ffc53d]">{minutesLabel(p.time)}</a>
            ))}
            {!picks.length && <span className="py-1.5 text-[13px] text-muted">Full</span>}
            {count > picks.length && <span className="text-[12px] text-muted">+{count - picks.length} more</span>}
          </div>
        ))}
      </div>
      {data.emergency && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-rose-soft px-5 py-3 text-[15px]">
          <span><b className="text-rose">In pain?</b> Next emergency slot {data.emergency.day === today ? 'today' : new Date(data.emergency.day + 'T12:00').toLocaleDateString('en-US', { weekday: 'long' })} at {minutesLabel(data.emergency.time)} with {DENTISTS.find((x) => x.id === data.emergency.dentist).short}</span>
          <a className="font-bold" href={url(`book/?t=emergency&d=${data.emergency.dentist}&day=${data.emergency.day}&time=${data.emergency.time}`)}>Book it</a>
        </div>
      )}
    </div>
  )
}
