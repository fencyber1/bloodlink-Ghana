# BLOODLINK GHANA

A full-stack web app that registers voluntary blood donors and matches them with
urgent blood requests across Ghana.

Built with **Next.js 16 (App Router, Server Actions)**, **TypeScript**,
**Tailwind CSS 4** and **`node:sqlite`** — zero native dependencies and no
external services.

## Features

- **Donor registration & profiles** — blood type, region/city, weight, last
  donation date, availability toggle, donation eligibility (12-week interval).
- **Emergency blood requests** — hospitals or any signed-in member post a need
  with urgency, units, location and clinical notes.
- **Compatibility matching engine** — on submit, every donor whose red cells
  are compatible, available, healthy and past the donation interval is
  notified, same-region first.
- **Pledge → contacted → donated** workflow with a live fulfilment counter that
  closes the request when all units are collected.
- **Donor directory** searchable by blood type, region and availability.
- **Role-aware dashboards** for donors, facilities and admins, with
  notifications and pledge/request history.
- Session auth (scrypt-hashed passwords, HTTP-only cookie, 30-day expiry).

## Getting started

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. The SQLite database is created and seeded
automatically on first request at `data/bloodlink.db`.

```bash
npm run build   # production build
npm start       # serve the production build
npm run lint    # eslint
```

## Deployment

The app needs a **writable, persistent** location for its SQLite file.

- Locally it lives at `data/bloodlink.db`.
- Set `BLOODLINK_DATA_DIR` to use another location (for example a mounted volume).
- On serverless hosts such as Vercel the project folder is read-only, so the app
  falls back to the writable temp dir (`os.tmpdir()`). That keeps the site
  running, but the data is **ephemeral and per-instance**: accounts registered
  against one function instance disappear when it restarts, and a later login
  can fail with "No account found for that email."
  For reliable accounts and sessions, deploy to a host with a persistent disk
  (Render, Railway, Fly.io with a volume) and point `BLOODLINK_DATA_DIR` at it,
  or move the database to a hosted service (Turso/libSQL or Postgres).

## Demo accounts

| Role     | Email                    | Password     |
| -------- | ------------------------ | ------------ |
| Donor    | `donor@example.com`      | `donor123`   |
| Hospital | `hospital@korle-bu.gh`   | `hospital123`|
| Admin    | `admin@bloodlink.gh`     | `admin123`   |

All seeded donor accounts use the password `donor123`.

## Project structure

```
src/
  app/
    page.tsx              Landing page (stats, how it works, compatibility matrix)
    register/             Donor / facility sign-up
    login/                Sign-in
    dashboard/            Role-aware hub: profile, pledges, requests, notifications
    requests/             Request board, new request, request detail + matches
    donors/               Donor directory
  components/             Header, footer, badges, form/UI primitives
  lib/
    blood.ts              Compatibility matrix, Ghana regions & cities, eligibility
    db.ts                 Schema, connection, seed data
    auth.ts               Password hashing and session handling
    actions.ts            Server actions (register, login, pledge, fulfill…)
    queries.ts            Reads and matching queries
    format.ts             Date helpers
  node-sqlite.d.ts        Minimal typings for Node's built-in sqlite module
```

## Matching rules

A donor is matched to a request when **all** of these hold:

1. Their blood type can be given to the requested type (red cell compatibility).
2. They are marked **available** and **in good health**.
3. Their last donation was **at least 12 weeks (84 days)** ago.

Same-region donors are surfaced first, then donors in the requested city.

> This is a demo application with sample data. It is not a medical device and
> must not be used for real clinical decisions.
