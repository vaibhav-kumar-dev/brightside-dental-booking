// Bookings made in the demo are kept in this browser only (localStorage).
import { TREATMENTS, DENTISTS, CLINIC, dayKey, nextDays, freeSlots, minutesLabel } from '../data/clinic.js'

const KEY = 'brightside-bookings-v1'
export const DEMO_PATIENT = { name: 'Sam Rivera', email: 'sam.rivera@example.com', phone: '(555) 010-4471' }

function seed() {
  // One upcoming visit for the demo patient, in the first free check-up slot three or more days out.
  const t = TREATMENTS.find((x) => x.id === 'checkup')
  for (const d of nextDays(14).slice(3)) {
    const slots = freeSlots('novak', t, d)
    if (slots.length) {
      const time = slots[Math.min(2, slots.length - 1)]
      return [{ id: 'BS-4821', treatment: 'checkup', dentist: 'novak', day: dayKey(d), time, ...DEMO_PATIENT, newPatient: false, plan: 'Membership plan', notes: '', reminders: ['sms', 'email'], createdAt: new Date(Date.now() - 6 * 86400000).toISOString(), status: 'booked', source: 'phone' }]
    }
  }
  return []
}

export function loadBookings() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch (e) { /* ignore */ }
  const s = seed()
  saveAll(s)
  return s
}

export function saveAll(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch (e) { /* ignore */ }
  try { window.dispatchEvent(new Event('brightside-bookings')) } catch (e) { /* ignore */ }
}

export function addBooking(b) {
  const list = loadBookings()
  const id = 'BS-' + String(4822 + list.length * 7 + Math.floor(Math.random() * 6))
  const booking = { ...b, id, createdAt: new Date().toISOString(), status: 'booked', source: 'online' }
  list.push(booking)
  saveAll(list)
  return booking
}

export function updateBooking(id, patch) {
  const list = loadBookings().map((b) => (b.id === id ? { ...b, ...patch } : b))
  saveAll(list)
  return list.find((b) => b.id === id)
}

export function resetBookings() {
  try { localStorage.removeItem(KEY) } catch (e) { /* ignore */ }
  return loadBookings()
}

// Busy blocks from bookings made in this browser, keyed "dentist:day", so they block the diary.
export function extraBusy(list, exceptId = null) {
  const map = {}
  list.filter((b) => b.status !== 'cancelled' && b.id !== exceptId).forEach((b) => {
    const t = TREATMENTS.find((x) => x.id === b.treatment)
    const k = `${b.dentist}:${b.day}`
    ;(map[k] = map[k] || []).push({ start: b.time, end: b.time + t.minutes, kind: 'booked' })
  })
  return map
}

export function whenLabel(b, opts = { weekday: 'long', day: 'numeric', month: 'long' }) {
  const d = new Date(b.day + 'T12:00:00')
  return `${d.toLocaleDateString('en-US', opts)} at ${minutesLabel(b.time)}`
}

export function hoursUntil(b, now = new Date()) {
  const d = new Date(b.day + 'T00:00:00')
  d.setMinutes(b.time)
  return (d - now) / 3600000
}

export function icsFor(b) {
  const t = TREATMENTS.find((x) => x.id === b.treatment)
  const dentist = DENTISTS.find((x) => x.id === b.dentist)
  const pad = (n) => String(n).padStart(2, '0')
  const [y, m, d] = b.day.split('-')
  const start = `${y}${m}${d}T${pad(Math.floor(b.time / 60))}${pad(b.time % 60)}00`
  const endM = b.time + t.minutes
  const end = `${y}${m}${d}T${pad(Math.floor(endM / 60))}${pad(endM % 60)}00`
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Brightside Dental demo//EN', 'BEGIN:VEVENT', `UID:${b.id}@brightside.example`,
    `DTSTART:${start}`, `DTEND:${end}`, `SUMMARY:${t.name} with ${dentist.short}`, `LOCATION:${CLINIC.street}, ${CLINIC.city}`,
    'DESCRIPTION:Demo booking. Please arrive 5 minutes early.', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
}

export function downloadIcs(b) {
  const blob = new Blob([icsFor(b)], { type: 'text/calendar' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `brightside-${b.id}.ics`
  a.click()
}
