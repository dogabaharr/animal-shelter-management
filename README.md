# Barınak Defteri: Animal Shelter Management System

A full-stack web application for small animal shelters and animal welfare associations in Turkey.
Staff manage animals, vaccines, adoptions, rescue reports, donations and expenses from their phones,
and every shelter gets a friendly public website with adoptable animals, donation details and a volunteer link.

> **Türkçe özet:** Barınak Defteri, hayvan barınaklarının ve derneklerin hayvan kayıtlarını, aşılarını,
> sahiplendirme başvurularını, ihbarlarını, bağış ve giderlerini telefondan kolayca takip etmesi için
> geliştirilmiş bir web uygulamasıdır. Her barınağın ayrıca sahiplendirme, bağış (IBAN) ve gönüllülük
> bilgilerini gösteren sevimli bir açık sitesi olur. Derneklere hiçbir ek maliyet çıkarmaz.

**Live demo:** https://barinak-defteri-demo.onrender.com (made-up data; panel login `0500 000 00 00` / `demo1234`).
The free server sleeps when idle, so the first visit can take about a minute.

![Public website](docs/screenshots/public-home.png)

## Why this project

I built it after talking to volunteers at local shelters. One or two people often look after
hundreds of animals and keep records in notebooks and Excel sheets, mostly on a phone, between other work.
So the design rules were:

- **Simple and phone-first.** Big touch targets, few required fields, one main action per screen.
- **No extra cost.** Donations go to the shelter's IBAN directly (no payment fees), no SMS, free hosting.
- **Private by default.** The public site only sees hand-picked fields; health notes, expenses and personal data stay in the panel.

## Features

**Staff panel (login required)**
- Dashboard: animals in the shelter, vaccines due this week, open rescue reports, donations this month, recent activity
- Animals: add in a few taps (unnamed animals get a number like `#214`), search by number, name or marks, photo upload with automatic resizing
- Vaccines: any vaccine type, overdue and upcoming lists, "done today" buttons, bulk vaccination for a whole group;
  each shelter picks which vaccines are required per species (rabies for cats and dogs by default) and sees who never got one
- Quick count: tap +/- per species to compare the real count with the records
- Adoption: applications from the website or phone, approve/reject, animals "looking for a home" with photo, age and description
- Rescue reports (ihbar) by phone or from the public site, with an optional map pin, tracked until closed
- Stock: the shelter adds and removes its own items (food, litter, medicine...), "+ Arrived" / "− Used" quick buttons,
  and an optional warning level that shows a "low stock" banner on the dashboard
- Volunteers: a simple list with call / WhatsApp buttons, tasks with a person and a date, "done" in one tap,
  a WhatsApp reminder and each volunteer's history
- Donations and expenses by month
- Settings: shelter details, logo, social media links, IBAN, vaccine/species/expense lists, staff accounts, adoption section, rescue form and public needs list on/off

**Public website (no login)**
- Adoptable animals with photos and an application form (with KVKK consent); the list opens with one button so the page stays short
- "Şu an ihtiyacımız var" (what we need now): low-stock item names, no amounts, so supporters know what to bring
- A clear "Personel girişi" (staff login) button at the top
- Donation info with one-tap IBAN copy, volunteer link via WhatsApp, emergency phone number
- Rescue report form: service area note, out-of-area warning, optional "add my location"
- Social media links and "about us"

**Privacy (KVKK, Turkey's data protection law)**
- A privacy notice (aydınlatma metni) filled in from the shelter's details, or the shelter's own text from Settings
- Forms ask people to confirm they read the notice; no bundled "I consent" checkbox
- Personal data is deleted automatically when it is no longer needed (rejected applications after 6 months, closed rescue reports after 1 year)
- Admins can find a person by phone and erase their data on request
- No tracking cookies, no analytics, fonts served from the app itself (nothing sent to third parties)

**Security**
- Passwords hashed with bcrypt, JWT in an `httpOnly`, `sameSite=strict` cookie
- Role-based access (admin / veterinarian / staff), rate-limited login and public form
- Every request body validated with Zod, every SQL query parameterized, Helmet headers

## Screenshots

| Dashboard | Vaccines |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Vaccines](docs/screenshots/health.png) |
| **Adoption** | **Donations** |
| ![Adoption](docs/screenshots/adoption.png) | ![Donations](docs/screenshots/donations.png) |

| Animals (phone) | Quick count (phone) | Public animal page (phone) |
| --- | --- | --- |
| ![Animals](docs/screenshots/mobile-animals.png) | ![Quick count](docs/screenshots/mobile-quick-count.png) | ![Animal page](docs/screenshots/mobile-public-animal.png) |

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, React Router 7, Vite, CSS Modules |
| Backend | Node.js, Express 5, Zod, bcrypt, JSON Web Tokens, Multer + Sharp (images) |
| Database | MariaDB 10.11 (MySQL-compatible; 28 tables, numbered SQL migrations) |

```
client/                 React app (panel + public site)
  src/pages/            one file per screen; pages/public/ is the public website
  src/components/       shared UI pieces (chips, photos, empty states...)
  src/context/          logged-in user and animal lists
server/                 REST API
  src/routes/           /api/v1 (staff) and /api/v1/public (website)
  src/controllers/      read the request, send the response
  src/services/         business logic and SQL
  src/validators/       Zod schemas for every form
  database/migrations/  000_...sql to 018_...sql
  scripts/              db:migrate and seed:demo
```

## Run it locally

You need Node.js 20+ and MariaDB 10.11 or newer (the one in XAMPP works).

```bash
# 1. Backend
cd server
cp .env.example .env          # then write your database user and password in .env
npm install
npm run db:migrate            # creates the database and all tables
npm run seed:demo             # optional: a made-up shelter with 14 animals
npm run dev                   # API on http://localhost:3000

# 2. Frontend (second terminal)
cd client
npm install
npm run dev                   # http://localhost:5173
```

- Public website: http://localhost:5173/
- Staff panel: http://localhost:5173/giris
  - With demo data: phone `0500 000 00 00`, password `demo1234`
  - Without demo data: the first visit shows a setup screen to create the admin account

## Database

The schema is normalized, with foreign keys, `CHECK` constraints and indexes for the common lists.
Main tables: `animals`, `animal_photos`, `vaccinations`, `vaccine_types`, `adoption_applications`, `adoptions`,
`contacts`, `rescue_cases`, `donations`, `expenses`, `supplies`, `volunteers`, `volunteer_tasks`, `users`, `shelter_profile`, `activity_logs`.
Each shelter runs its own copy (one database per shelter), which keeps the first version simple.

## Demo photos

The demo animal photos are free-licensed images from Wikimedia Commons (CC0 / public domain);
see [server/scripts/demo-photos/CREDITS.md](server/scripts/demo-photos/CREDITS.md).

## Roadmap


- Automated tests (Vitest + Supertest)
- One-time Excel import of existing records
- Treatments and medication tracking
