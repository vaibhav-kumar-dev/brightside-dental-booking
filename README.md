# Brightside Dental: clinic website with online booking (demo)

**Live demo:** https://vaibhav-kumar-dev.github.io/brightside-dental-booking/
**Demo video:** [screenshots/brightside-demo.mp4](screenshots/brightside-demo.mp4) (1 min, captions, no sound)

![Brightside Dental on desktop and phone](screenshots/cover.jpg)

A website for a made-up dental clinic, built the way a real clinic site should work: fast static pages
for search, real free slots on the home page, booking in four short steps, a patient portal, and a
front desk diary where online bookings land straight away.

Everything about the clinic is sample data. Bookings are kept in your browser only, and nobody is
contacted. The pages carry `noindex` so the made-up clinic never shows up in search.

## What it does

**Home page**
- "Free check-up slots" card worked out live from the clinic diary, each slot one click from booking
- Next emergency slot, treatments with times and prices, a full price list and a membership plan
- Team, opening hours, a simple street map, FAQ
- `Dentist` structured data (JSON-LD): address, opening hours, team, offers and a booking action

**Booking** (`/book/`)
1. Treatment, with duration and price
2. Clinician, or "first available", with each person's next free time
3. Day and time: only slots that fit the treatment length are offered, grouped by morning, afternoon and evening
4. Details with validation, payment type, notes, text or email reminders, and the 24-hour cancellation rule

Then a confirmation with a calendar file (`.ics`), a Google Calendar link and a link to manage it.
Deep links work too, for example `/book/?t=checkup&d=okoye` from a "Book with Dr. Okoye" button.

**My visits** (`/portal/`)
- Upcoming appointments: add to calendar, move to another free slot, or cancel. Inside 24 hours both are locked.
- Medical history form for new patients, a written treatment plan with the cost, and past visits

**Front desk** (`/desk/`)
- Day diary with a column per clinician, lunch breaks and a live "now" line
- Online bookings highlighted, with the patient's notes
- Check patients in, mark them in the chair, done, or a no-show
- Appointments, online bookings, free time left and check-ins for the day

## How the diary works

Opening hours, clinicians' working days and treatment lengths live in
[src/data/clinic.js](src/data/clinic.js). Each clinician's existing appointments are generated from the
date, so every visitor sees the same diary, and bookings made in the browser are added on top. A slot
is offered only when the whole treatment fits before the next appointment or closing time, and never
less than 90 minutes from now.

## Stack

- **Astro** for static, fast pages (no JavaScript on the content sections)
- **React islands** only where it is interactive: free-slots card, booking, portal, front desk
- **Tailwind CSS v4** with the design tokens in `src/styles/global.css`
- Fonts: Outfit and Atkinson Hyperlegible (made for readability), self-hosted, SIL Open Font License

```
src/
  pages/            index.astro, book.astro, portal.astro, desk.astro
  layouts/Base.astro
  components/       NextSlots, BookingApp, PortalApp, FrontDesk (React)
  data/clinic.js    clinic, team, treatments, prices, slot logic
  lib/bookings.js   saving bookings, calendar files, reschedule helpers
```

## Screenshots

| Pick a time | Front desk diary |
|---|---|
| ![Booking](screenshots/booking-times.png) | ![Front desk](screenshots/front-desk.png) |

## Run it locally

```bash
npm install
npm run dev      # http://localhost:4321/brightside-dental-booking/
npm run build    # static site into docs/
```

## For a real clinic

The same front end connects to the clinic's practice management system or a booking API (for example
Dentally, Cliniko or a custom Laravel or Supabase back end), with SMS reminders through Twilio and
card deposits through Stripe for long appointments.

## License

Code: MIT. Fonts: SIL Open Font License 1.1.

Built by Vaibhav Kumar.
