# Velvet & Reel — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (Red-Green-Refactor)**, Clean Architecture, and SOLID principles.

## Tech Stack
- **Backend:** Node.js (v24), Express, built-in `node:sqlite`, HMAC-SHA256 JWT + `scrypt` auth (`node:crypto`), Jest, Supertest
- **Frontend:** React (Vite), Tailwind CSS, Framer Motion, Three.js (`@react-three/fiber`, `@react-three/drei`), Lucide Icons

## Project Structure
```text
event-ticket-booking/
├── backend/
│   ├── src/
│   │   ├── config/        # SQLite schema & catalog seed
│   │   ├── controllers/   # HTTP request/response handlers
│   │   ├── middleware/    # JWT authentication, RBAC, error handling
│   │   ├── models/        # Domain error definitions
│   │   ├── repositories/  # SQLite persistence & transactional seat/wallet locking
│   │   ├── routes/        # Express route definitions
│   │   ├── services/      # Business rules & validation
│   │   ├── utils/         # Password hashing & JWT helpers
│   │   ├── app.js         # Composition root (createApp factory)
│   │   └── server.js      # HTTP server entrypoint (port 5000)
│   └── tests/             # Supertest + Jest TDD suites
├── frontend/              # React + Vite + Tailwind + Three.js SPA (port 5173)
├── prompts/               # AI-assisted TDD session logs & prompts
└── README.md
```

## Getting Started

### 1. Backend API (`http://localhost:5000`)
```bash
cd backend
npm install
npm test
npm start
```

### 2. Frontend UI (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api/*` requests directly to `http://localhost:5000`.

## Key Features & Pages
- **Events Catalog & 3D Collector Pass:** Interactive 3D ticket pass (with CSS 3D fallback when WebGL is unavailable), live search (title, venue, `event_code`), category tabs, INR price range filter, and date range filter.
- **Seat Picker & INR Checkout:** Interactive auditorium seat map (plus overflow quantity selector when needed) supporting **Pay on Event**, **INR Payment Gateway** (`UPI` / `Card`), and **VelvetMoney** wallet balance.
- **My Bookings & Cancellation Refunds:** Cancel upcoming bookings and choose **VelvetMoney** (instant wallet credit) or **Bank Account Transfer** (Account Holder Name, Account Number, IFSC validation).
- **Login / Register, Profile & Help Pages:** Dedicated Sign In / Register view (`user` / `admin` roles), Profile page with `VelvetMoney` wallet balance, refund activity log, and Logout, plus a Help Center & FAQs page.
- **Admin Event Manager:** Create, edit, add seats to, and delete events directly from the UI.

## Key API Endpoints
- `GET /api/health` — Service health check
- `POST /api/auth/register` — Register a `user` or `admin` account
- `POST /api/auth/login` — Authenticate and receive a JWT
- `GET /api/auth/me` — Fetch current authenticated user and `velvet_money_balance`
- `GET /api/events` — List events (`?category=&search=`)
- `GET /api/events/search` — Search/filter by `name`, `venue`, `category`, `min_price`, `max_price`, `start_date`, `end_date`
- `GET /api/events/:id` — Event details with live `occupied_seats`
- `POST /api/events` — Create event (`admin` only, enforces unique `event_code`)
- `PUT /api/events/:id` & `PATCH /api/events/:id` — Update event (`admin` only)
- `POST /api/events/:id/add-seats` — Add seats to event (`admin` only)
- `DELETE /api/events/:id` — Delete event (`admin` only)
- `POST /api/events/:id/book` & `POST /api/bookings` — Atomically lock seats/tickets and create an INR booking (`pay_at_venue`, `upi`, `card`, `velvet_money`)
- `GET /api/bookings` & `GET /api/bookings/me` — List authenticated user's bookings
- `POST /api/bookings/:id/cancel` & `PATCH /api/bookings/:id/cancel` — Cancel booking before event start (booking owner only), release seats, and credit `velvet_money` or initiate `bank_account` refund

## Screenshots

### Upcoming Events Catalog & Filters (`http://localhost:5173`)
![Velvet & Reel Events Catalog](docs/screenshots/01-events-catalog.png)

## Test Report

Executed `npm test -- --coverage --verbose` inside `backend/` (Jest v29 + Supertest + in-memory `node:sqlite`):

```text
PASS tests/events.test.js (9 tests)
PASS tests/bookings.test.js (13 tests)
PASS tests/auth.test.js (5 tests)
PASS tests/health.test.js (1 test)

Test Suites: 4 passed, 4 total
Tests:       28 passed, 28 total
Snapshots:   0 total
```

| Scope | % Stmts | % Branch | % Funcs | % Lines |
| --- | ---: | ---: | ---: | ---: |
| **All files** | **87.63** | **70.19** | **100.00** | **89.35** |
| `src/app.js` | 100.00 | 0.00 | 100.00 | 100.00 |
| `src/config/database.js` | 73.07 | 48.38 | 100.00 | 74.50 |
| `src/controllers/*` | 94.59 | 50.00 | 100.00 | 94.59 |
| `src/middleware/*` | 74.19 | 50.00 | 100.00 | 74.19 |
| `src/models/AppError.js` | 100.00 | 0.00 | 100.00 | 100.00 |
| `src/repositories/*` | 91.37 | 76.47 | 100.00 | 92.02 |
| `src/routes/*` | 100.00 | 50.00 | 100.00 | 100.00 |
| `src/services/*` | 83.75 | 74.19 | 100.00 | 85.34 |
| `src/utils/security.js` | 82.22 | 74.19 | 100.00 | 97.36 |

Frontend production bundle (`npm run build` in `frontend/`): `vite build` transformed `2519 modules` with 0 errors (`dist/index.html`, CSS, and JS bundles generated).

## My AI Usage

### AI Tools Used
- **Gemini (Antigravity AI Coding Assistant):** Used across backend architecture, TDD test authoring, frontend React/Tailwind integration, and final requirement auditing.

### How I Used AI
- **Backend & TDD Workflow:** Collaborated with Gemini to structure the Clean Architecture layers (`routes`, `controllers`, `services`, `repositories`, `middleware`), write Jest + Supertest integration tests (`health.test.js`, `auth.test.js`, `events.test.js`, `bookings.test.js`) before implementing handlers, and enforce SQLite transactional seat locking (`BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK`).
- **Frontend SPA & Interactive UX:** Used Gemini to scaffold and wire the React + Tailwind CSS components (`App.jsx`, `BookingModal.jsx`, `CancelRefundModal.jsx`, `AdminEventModal.jsx`, `AuthPageView.jsx`, `ProfileView.jsx`, `HelpView.jsx`, and the `HolographicTicket3D.jsx` WebGL card with CSS 3D fallback).
- **Requirement Audit & Edge Cases:** Used Gemini to audit the repository against the kata specification, catching and fixing edge cases such as upcoming-only default filtering on `GET /api/events`, strict owner-only booking cancellation (`403` for non-owners including admins), `total_seats >= seats_available` guards, and integer ticket-count validation.

### Reflection on Workflow Impact
Using AI significantly sped up boilerplate setup (Express wiring, Tailwind component layouts, and comprehensive Supertest test cases) and helped catch subtle edge cases early. At the same time, reviewing every generated rule against the kata specification remained essential—for example, ensuring cancellation strictly enforces booking ownership and verifying raw conversation transcripts are archived alongside documentation.
