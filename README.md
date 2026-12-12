# DealFlow
**Match businesses by what they need and what they offer.** Built for HackNova 2026.

**Live demo:** https://dealflowr.vercel.app (login: `demo@dealflow.com` / `demo12345`)

## Screenshots
| | |
|---|---|
| ![Landing page with 3D Need meets Offer scene](docs/screenshots/01-landing.png) **Landing** (Three.js "Need meets Offer") | ![Explainable matches, day theme](docs/screenshots/02-matches-day.png) **Matches** with score and reasons |
| ![Posting a need by voice](docs/screenshots/03-voice-post.png) **Fill a listing by voice** | ![Meetings and video calls](docs/screenshots/04-meetings.png) **Meetings** and video calls |

![Matches in night theme](docs/screenshots/05-matches-night.png)

## Problem
Small businesses (shops, agencies, manufacturers, freelancers) waste time finding the right local partner:
a cafe needs a delivery partner, an agency needs a developer, a factory needs buyers. Today this happens through
random WhatsApp groups, cold calls and word of mouth. There is no simple place where **what I need** is
matched to **what someone else offers**, and no way to know *why* a suggestion is good.

## Approach
Every business posts **Needs** and **Offers**. DealFlow's matching engine compares each of my Needs with other
businesses' Offers (and my Offers with their Needs) and gives a score out of 100.

**Explainable scoring (no black box):**

| Factor | Points | Rule |
|---|---|---|
| Category | 40 | Same category = 40, related category (e.g. Finance~Legal, IT~Marketing) = 15 |
| Tags | up to 40 | `40 x shared tags / size of the smaller tag set` |
| Location | 20 | Same city (case-insensitive) |

Each match shows the score, a label (Excellent / Good / Possible) and a line per factor, e.g.
*"Same category: Marketing (+40)", "Shared tags (1 of 2): seo (+20)", "Same city: Pune (+20)"*.
Matches below 30 are hidden. Paused listings and your own listings are never matched.
The engine is a pure Java class (`MatchingEngine`) with 8 unit tests.

**Tech:** Spring Boot 3 (Java 21), Spring Security + JWT, MySQL, JPA, React + Vite.

## Features
1. Signup / login (JWT, BCrypt-hashed passwords)
2. Business profile
3. Post, edit, pause and delete Needs and Offers
4. Matching engine with score and reasons
5. Dashboard showing matches, with contact details for matched businesses
6. Seed data, so the demo is never empty
8. Meetings: start an instant video call or schedule one, invite a matched business (they see it in their Meetings page), or share the private link with any client (no account needed). Video by Jitsi Meet; DealFlow stores only the title, time and a random room code.
7. Voice assistant (Chrome/Edge): say "I need a web developer in Pune" to fill the post form, "read my matches" to hear your top matches, or "open profile" / "log out" to navigate. Uses the browser Web Speech API; DealFlow never records or stores audio.

## Business model
- **Who pays:** small and medium businesses (SMEs), and later trade bodies / industrial parks / incubators who want a private network for their members.
- **Free plan:** profile, up to 3 active listings, see top 3 matches (name, city, score and reasons).
- **Pro plan, Rs 499 per month:** unlimited listings, all matches, contact details unlocked, email alerts for new matches.
- **Business Network, Rs 4,999 per month:** white-label portal for a chamber of commerce or incubator, analytics on member deals.
- **Why it works:** one successful partner match is worth far more than Rs 499 to an SME. Low cost to serve, and every new business makes the matches better for everyone (network effect). Cities and categories can be launched one at a time.

## Privacy and responsible data use
- Passwords are stored only as BCrypt hashes. Login uses signed JWT tokens that carry only a user id.
- We collect the minimum: email + password for the account, and business info the owner chooses to enter.
- Other businesses only ever see: business name, description, category, city, website, and the optional **contact email** the owner entered for business use. Login email, user ids and password data are never returned by any API.
- Users can only read, edit or delete their own data. Someone else's listing returns "not found".
- Login errors do not reveal whether an email exists.
- Matching is a transparent rule set. There is no hidden profiling and no data is sold.
- Users can delete their listings at any time.
- Next steps (not in this demo): account deletion, email verification, rate limiting, HTTPS.

## Run it
**Quick way:** `powershell -File start.ps1` (starts MySQL, backend, frontend and opens the browser).

**Manual:**
1. MySQL on `localhost:3306`, user `root`, empty password (or set `DB_USER`, `DB_PASSWORD`, `DB_URL`).
2. Backend: `cd backend && mvn spring-boot:run` (no MySQL? add `-Dspring-boot.run.profiles=h2`)
3. Frontend: `cd frontend && npm install && npm run dev` then open http://localhost:5173

Sample data is created automatically on the first run. **Login: `demo@dealflow.com` / `demo12345`.**
(All sample accounts use password `demo12345`.)

Set a strong `JWT_SECRET` environment variable outside the demo.

## Tests
`cd backend && mvn test` (17 tests: scoring engine, auth, listings, matching flow, privacy checks).

## API
| Method | URL | Auth |
|---|---|---|
| POST | `/api/auth/signup`, `/api/auth/login` | no |
| GET / PUT | `/api/profile/me` | yes |
| POST | `/api/listings` | yes |
| GET | `/api/listings/mine` | yes |
| PUT / DELETE | `/api/listings/{id}` | yes |
| GET | `/api/matches?minScore=30` | yes |
