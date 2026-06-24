# MediQueue Rwanda

Real-time healthcare service availability platform for clinics and hospitals in Kigali. Mobile-friendly, no patient login required.

## Features

### Patient Portal (public)
- Search facilities by name, district, or service type
- Filter by district, service category, open now, low wait
- Location-aware sorting (browser geolocation)
- Facility detail pages with live status, physicians, lab tests, maps links
- Compare up to 3 facilities side-by-side
- Report stale data (anonymous)

### Facility Staff Dashboard
- Login with facility code + PIN
- One-tap service status toggles (open / limited / closed)
- Queue increment/decrement with auto wait-time calculation
- Physician on-duty toggles
- Lab test availability checklist
- Pause updates during shift handover

### Facility Admin Panel
- Staff management and analytics overview
- Feedback inbox for patient-reported data issues
- Profile and subscription view

### Super Admin Panel
- Platform-wide stats (facilities, queries, MRR, data freshness)
- Facility onboarding and status management
- Global configuration

## Tech Stack

- **Frontend:** Next.js 16, React 19, Tailwind CSS 4 (PWA-ready)
- **Backend:** Next.js API routes
- **Database:** PostgreSQL + Prisma ORM
- **Auth:** JWT (HTTP-only cookies) for staff/admin only
- **Real-time:** Server-Sent Events (SSE)

## Quick Start

### 1. Start PostgreSQL (Docker)

```bash
npm run docker:up
```

### 2. Configure environment

```bash
cp .env.example .env
```

### 3. Install & migrate

```bash
npm install
npm run db:push
npm run db:seed
```

### 4. Run development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Demo access (passwordless)

All portal logins use **magic links** — no passwords during the pilot.

1. Open [http://localhost:3000/login](http://localhost:3000/login)
2. Tap any profile card to sign in instantly
3. Or copy a link to share with your team

Role-specific pages: `/staff/login`, `/admin/login`, `/super/login`

## Project Structure

```
src/
  app/
    page.tsx                 # Patient search home
    facilities/[slug]/       # Facility detail
    compare/                 # Side-by-side compare
    staff/                   # Staff quick-update dashboard
    admin/                   # Facility admin panel
    super/                   # Super admin panel
    api/                     # REST API routes
  components/                # UI components
  lib/                       # Auth, Prisma, utilities
prisma/
  schema.prisma              # Database schema
  seed.ts                    # Sample Kigali facilities
```

## Roadmap (from spec)

- [ ] Kinyarwanda localisation (phase 2)
- [ ] MTN MoMo / Airtel Money subscription payments
- [ ] Twilio SMS OTP and stale-data reminders
- [ ] Google Maps embed
- [ ] Redis cache layer
- [ ] Playwright E2E tests

## License

Private — MediQueue Rwanda
