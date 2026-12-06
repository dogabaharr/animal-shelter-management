<div align="center">

# 🐾 Barınak Defteri

**A free, phone-first management app for animal shelters and animal welfare associations in Turkey.**

Animals, vaccines, adoptions, rescue reports, donations, stock and volunteers in one place,
plus a friendly public website for every shelter.

[![Live demo](https://img.shields.io/badge/Live%20demo-open-18805F?style=for-the-badge)](https://barinak-defteri-demo.onrender.com)

![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?logo=express&logoColor=white)
![MariaDB](https://img.shields.io/badge/MariaDB-003545?logo=mariadb&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?logo=zod&logoColor=white)

<img src="docs/screenshots/public-home.png" alt="Public website of a demo shelter" width="900">

</div>

> **Türkçe özet:** Barınak Defteri, hayvan barınaklarının ve derneklerin hayvan kayıtlarını, aşılarını,
> sahiplendirme başvurularını, ihbarlarını, bağışlarını, mama/malzeme stoğunu ve gönüllülerini telefondan
> kolayca takip etmesi için geliştirilmiş bir web uygulamasıdır. Her barınağın ayrıca sahiplendirme, bağış (IBAN)
> ve gönüllülük bilgilerini gösteren sevimli bir açık sitesi olur. Derneklere hiçbir ek maliyet çıkarmaz.

**Try it:** open the [live demo](https://barinak-defteri-demo.onrender.com), press **🔑 Personel girişi**
and log in with `0500 000 00 00` / `demo1234`. All data is made up.
The free server sleeps when idle, so the first visit can take about a minute.

## Why this project

I built it after talking to volunteers at local shelters. One or two people often look after
hundreds of animals and keep records in notebooks and Excel sheets, mostly on a phone, between other work.
So the design rules were:

- 📱 **Simple and phone-first.** Big touch targets, few required fields, one main action per screen.
- 💸 **No extra cost.** Donations go to the shelter's IBAN directly (no payment fees), no SMS, free hosting.
- 🔒 **Private by default.** The public site only sees hand-picked fields; health notes, expenses and personal data stay in the panel.

## Screenshots

| Staff panel home | Vaccines |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Vaccines](docs/screenshots/health.png) |
| **Stock** | **Volunteers** |
| ![Stock](docs/screenshots/stock.png) | ![Volunteers](docs/screenshots/volunteers.png) |
| **Adoption** | **Donations** |
| ![Adoption](docs/screenshots/adoption.png) | ![Donations](docs/screenshots/donations.png) |

<p align="center"><b>On a phone</b></p>

| Public animal page | Panel home | Animals | Quick count |
| --- | --- | --- | --- |
| ![Animal page](docs/screenshots/mobile-public-animal.png) | ![Panel home](docs/screenshots/mobile-dashboard.png) | ![Animals](docs/screenshots/mobile-animals.png) | ![Quick count](docs/screenshots/mobile-quick-count.png) |

## Features

### 🏠 Staff panel (login required)

| Module | What it does |
| --- | --- |
| **Home** | Animals in the shelter, vaccines due this week, open rescue reports, donations this month, low-stock and volunteer task reminders, recent activity |
| **Animals** | Add in a few taps (unnamed animals get a number like `#214`), search by number, name or marks, photos resized automatically |
| **Vaccines** | Any vaccine type, overdue and upcoming lists, "done today" buttons, bulk vaccination; each shelter picks the required vaccines per species and sees who never got one |
| **Quick count** | Tap +/- per species to compare the real count with the records |
| **Adoption** | Applications from the website or phone, approve/reject, animals "looking for a home" with photo, age and description |
| **Rescue reports** | Reports by phone or from the public site, with an optional map pin, tracked until closed |
| **Volunteers** | Volunteer list with call / WhatsApp buttons, tasks with a person and a date, "done" in one tap, WhatsApp reminder, each volunteer's history |
| **Stock** | The shelter adds its own items (food, litter, medicine...), "+ Geldi" / "− Kullanıldı" quick buttons, a low-stock warning level |
| **Donations & expenses** | Monthly lists and totals |
| **Settings** | Shelter details, logo, social links, IBAN, vaccine/species/expense lists, staff accounts, switches for the public adoption section, rescue form and needs list |

### 🌐 Public website (no login)

- Adoptable animals with photos and an application form; the list opens with one button so the page stays short
- "Şu an ihtiyacımız var" (what we need now): low-stock item names, without amounts
- Donation info with one-tap IBAN copy, volunteer link via WhatsApp, emergency phone number
- Rescue report form with a service area note and optional "add my location"
- Social media links, "about us" and a clear **🔑 Personel girişi** (staff login) button

### 🛡️ Privacy (KVKK, Turkey's data protection law)

- A privacy notice (aydınlatma metni) filled in from the shelter's details, or the shelter's own text
- Forms ask people to confirm they read the notice; no bundled "I consent" checkbox
- Personal data is deleted automatically when no longer needed (rejected applications after 6 months, closed rescue reports after 1 year)
- Admins can find a person by phone and erase their data; removing a volunteer deletes their name and phone
- No tracking cookies, no analytics, fonts served from the app itself

### 🔐 Security

- Passwords hashed with bcrypt, JWT in an `httpOnly`, `sameSite=strict` cookie
- Role-based access (admin / veterinarian / staff), rate-limited login and public forms
- Every request body validated with Zod, every SQL query parameterized, Helmet headers

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, React Router 7, Vite, CSS Modules |
| Backend | Node.js, Express 5, Zod, bcrypt, JSON Web Tokens, Multer + Sharp (images) |
| Database | MariaDB 10.11 (MySQL-compatible; 28 tables, numbered SQL migrations) |
| Hosting (demo) | Render (free web service) + a free hosted MariaDB |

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

## Database

The schema is normalized, with foreign keys, `CHECK` constraints and indexes for the common lists.
Main tables: `animals`, `animal_photos`, `vaccinations`, `vaccine_types`, `adoption_applications`, `adoptions`,
`contacts`, `rescue_cases`, `donations`, `expenses`, `supplies`, `volunteers`, `volunteer_tasks`, `users`,
`shelter_profile`, `activity_logs`.
Each shelter runs its own copy (one database per shelter), which keeps the first version simple.

## Run it locally

<details>
<summary>Setup steps (Node.js 20+ and MariaDB 10.11+; the MariaDB in XAMPP works)</summary>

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

</details>

## Roadmap

- Automated tests (Vitest + Supertest)
- One-time Excel import of existing records
- Treatments and medication tracking

## Credits

Demo animal photos are free-licensed images from Wikimedia Commons (CC0 / public domain);
see [server/scripts/demo-photos/CREDITS.md](server/scripts/demo-photos/CREDITS.md).

<div align="center">

Made with 💛 for shelter volunteers by **Doğa Bahar Önen**

</div>
