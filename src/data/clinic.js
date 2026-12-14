// Brightside Dental is a made-up clinic. Names, address, phone and prices are sample data.

export const CLINIC = {
  name: 'Brightside Dental',
  city: 'Alder Vale',
  street: '212 Orchard Street',
  postcode: 'AV4 2PL',
  phone: '(555) 014-2290',
  email: 'hello@brightside.example',
  hours: [
    ['Monday', '8:00', '18:00'],
    ['Tuesday', '8:00', '18:00'],
    ['Wednesday', '8:00', '18:00'],
    ['Thursday', '8:00', '20:00'],
    ['Friday', '8:00', '17:00'],
    ['Saturday', '9:00', '13:00'],
    ['Sunday', null, null]
  ]
}

export const DENTISTS = [
  { id: 'okoye', name: 'Dr. Hannah Okoye', role: 'General and family dentist', short: 'Dr. Okoye', years: 14, langs: 'English, Yoruba', bio: 'Looks after most of our families, from first check-ups to crowns. Known for explaining every step before she starts.', color: '#176B5B', days: [1, 2, 3, 4, 5] },
  { id: 'silva', name: 'Dr. Mateo Silva', role: 'Implants and oral surgery', short: 'Dr. Silva', years: 11, langs: 'English, Portuguese, Spanish', bio: 'Places implants and handles wisdom teeth. Plans every case with a 3D scan, so you see the result first.', color: '#3657A6', days: [1, 3, 4, 6] },
  { id: 'lindqvist', name: 'Dr. Grace Lindqvist', role: 'Cosmetic dentistry and aligners', short: 'Dr. Lindqvist', years: 9, langs: 'English, Swedish', bio: 'Whitening, bonding and clear aligners. Will tell you honestly when a smaller change looks better.', color: '#9A3E73', days: [2, 4, 5, 6] },
  { id: 'novak', name: 'Lea Novak', role: 'Dental hygienist', short: 'Lea (hygienist)', years: 7, langs: 'English, Croatian', bio: 'Gentle, thorough cleans and the best flossing advice in Alder Vale. Great with nervous patients.', color: '#B0700B', days: [1, 2, 3, 4, 5] }
]

export const TREATMENTS = [
  { id: 'checkup', name: 'Check-up and clean', minutes: 45, price: 95, who: ['okoye', 'novak'], group: 'Routine care', blurb: 'Exam, X-rays when due, scale and polish. Most patients come twice a year.' },
  { id: 'hygiene', name: 'Hygienist appointment', minutes: 30, price: 75, who: ['novak'], group: 'Routine care', blurb: 'Deep clean below the gum line, stain removal and a plan for problem areas.' },
  { id: 'kids', name: 'Children’s check-up', minutes: 30, price: 45, who: ['okoye', 'novak'], group: 'Routine care', blurb: 'Relaxed visits for under-16s, with fissure sealants and fluoride varnish if needed.' },
  { id: 'emergency', name: 'Emergency appointment', minutes: 30, price: 120, who: ['okoye', 'silva'], group: 'Urgent', blurb: 'Toothache, swelling or a broken tooth. We keep slots free every day for this.' },
  { id: 'filling', name: 'White filling', minutes: 45, price: 140, who: ['okoye', 'lindqvist'], group: 'Treatment', blurb: 'Tooth-coloured composite, matched to your shade. Price is per tooth, from.' },
  { id: 'whitening', name: 'Whitening consultation', minutes: 30, price: 0, who: ['lindqvist'], group: 'Cosmetic', blurb: 'Shade check and a plan for in-chair or take-home whitening. Free, no obligation.' },
  { id: 'aligners', name: 'Clear aligner consultation', minutes: 30, price: 0, who: ['lindqvist'], group: 'Cosmetic', blurb: 'Scan of your teeth and a preview of the result before you decide. Free.' },
  { id: 'implant', name: 'Implant consultation', minutes: 45, price: 60, who: ['silva'], group: 'Treatment', blurb: 'Exam, 3D scan and a written plan with the full cost, deducted if you go ahead.' }
]

export const PRICES = [
  ['Check-up and clean', 95, 'Includes X-rays when due'],
  ['Hygienist appointment', 75, '30 minutes'],
  ['Children’s check-up', 45, 'Under 16'],
  ['Emergency appointment', 120, 'Treatment priced on the day'],
  ['White filling', 140, 'From, per tooth'],
  ['Crown', 890, 'From, ceramic'],
  ['Root canal, front tooth', 650, 'From'],
  ['Teeth whitening, take-home', 320, 'Custom trays and gel'],
  ['Clear aligners', 2900, 'From, full treatment'],
  ['Single implant with crown', 2650, 'From, all appointments included']
]

export const FAQ = [
  ['Do you take new patients?', 'Yes. Book any appointment online and tick "New patient". We send a short medical history form to fill in before you arrive.'],
  ['What if I need to cancel?', 'Cancel or move your appointment in the patient portal up to 24 hours before. Later than that we may charge a $30 fee, unless it is an emergency.'],
  ['Can I pay monthly?', 'Our membership plan covers two check-ups and two hygienist visits a year for $24 a month, plus 10% off other treatment.'],
  ['I am nervous about the dentist.', 'Tell us when you book. We give you more time, explain each step, and agree a stop signal before we start.'],
  ['Is there parking?', 'Free parking behind the building, and the number 4 bus stops outside.']
]

// ----- scheduling -----

export const SLOT = 15 // minutes

export function hoursFor(date) {
  const row = CLINIC.hours[(date.getDay() + 6) % 7]
  if (!row[1]) return null
  const [oh, om] = row[1].split(':').map(Number)
  const [ch, cm] = row[2].split(':').map(Number)
  return { open: oh * 60 + om, close: ch * 60 + cm }
}

function rng(seed) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
}

export function dayKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Already-booked blocks for a dentist on a day, generated from the date so every visitor sees the same diary.
export function seededBusy(dentistId, date) {
  const h = hoursFor(date)
  if (!h) return []
  const seed = Number(dayKey(date).replace(/-/g, '')) + dentistId.charCodeAt(0) * 131 + dentistId.charCodeAt(1) * 17
  const r = rng(seed)
  const busy = []
  for (let t = h.open; t < h.close; t += SLOT) {
    if (t === 12 * 60 + 30 || t === 12 * 60 + 45) { busy.push({ start: t, end: t + SLOT, kind: 'lunch' }); continue }
    if (r() < 0.5) {
      const len = [30, 30, 45, 60][Math.floor(r() * 4)]
      busy.push({ start: t, end: Math.min(t + len, h.close), kind: 'booked' })
      t += len - SLOT
    }
  }
  return busy
}

// Free start times for a treatment with one dentist on one day.
export function freeSlots(dentistId, treatment, date, extraBusy = [], now = new Date()) {
  const dentist = DENTISTS.find((d) => d.id === dentistId)
  const h = hoursFor(date)
  if (!h || !dentist.days.includes(date.getDay())) return []
  const busy = seededBusy(dentistId, date).concat(extraBusy)
  const out = []
  const sameDay = dayKey(date) === dayKey(now)
  const earliest = sameDay ? now.getHours() * 60 + now.getMinutes() + 90 : 0
  for (let t = h.open; t + treatment.minutes <= h.close; t += SLOT) {
    if (t < earliest) continue
    const end = t + treatment.minutes
    if (busy.some((b) => t < b.end && end > b.start)) continue
    out.push(t)
  }
  return out
}

export function minutesLabel(m) {
  const h = Math.floor(m / 60)
  const mm = String(m % 60).padStart(2, '0')
  return `${h}:${mm}`
}

export function nextDays(n, from = new Date()) {
  const out = []
  for (let i = 0; i < n; i++) {
    const d = new Date(from)
    d.setHours(12, 0, 0, 0)
    d.setDate(d.getDate() + i)
    out.push(d)
  }
  return out
}

// First free slot across the given dentists for a treatment, within two weeks.
export function firstAvailable(treatment, dentistIds, extra = {}, now = new Date()) {
  for (const d of nextDays(14, now)) {
    let best = null
    for (const id of dentistIds) {
      const slots = freeSlots(id, treatment, d, extra[`${id}:${dayKey(d)}`] || [], now)
      if (slots.length && (!best || slots[0] < best.time)) best = { dentist: id, day: dayKey(d), time: slots[0] }
    }
    if (best) return best
  }
  return null
}
