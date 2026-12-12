# Session 01 — Backend Architecture & TDD Cycles

## Initial Prompt — Project & Health Endpoint (RED -> GREEN)
> Initialize a Node.js + Express backend for an Event Ticket Booking System following strict TDD (Red-Green-Refactor), Clean Architecture, and SOLID principles. Start by creating the repository structure (`controllers`, `middleware`, `models`, `repositories`, `routes`, `services`) and writing a failing Supertest integration test for `GET /api/health` before implementing `src/app.js`.

### Outcome
- `549b78a`: Added `backend/tests/health.test.js` (`RED`).
- `fd6de5b`: Added minimal Express handler in `backend/src/app.js` returning `{ status: 'ok', service: 'event-ticket-booking-api' }` (`GREEN`).

---

## Prompt 2 — Clean Architecture, Auth & Events API (TDD)
> Implement SQLite persistence (using Node 24's built-in `node:sqlite`) and JWT + `scrypt` authentication (using `node:crypto`) using Clean Architecture (`repositories`, `services`, `controllers`, `routes`, `middleware`).
>
> Requirements:
> 1. Write failing tests first in `backend/tests/auth.test.js` and `backend/tests/events.test.js`.
> 2. Support `POST /api/auth/register` (`user` or `admin`), `POST /api/auth/login`, and `GET /api/auth/me` with Bearer JWT verification.
> 3. Seed the 4 Velvet & Reel catalog events and support `GET /api/events` (with `category` and `search` filters), `GET /api/events/:id` (including live `occupied_seats`), and admin-only `POST`, `PATCH`, `DELETE /api/events`.
> 4. Keep `createApp({ dbPath, seed })` injectable so tests run fast in `:memory:` SQLite without touching disk.

### Outcome
- **RED:** `tests/auth.test.js` and `tests/events.test.js` failed with `TypeError: createApp is not a function`.
- **GREEN:** Implemented `database.js`, `security.js`, `AppError.js`, `userRepository.js`, `eventRepository.js`, `authService.js`, `eventService.js`, `authMiddleware.js`, `errorMiddleware.js`, `authController.js`, `eventController.js`, `authRoutes.js`, `eventRoutes.js`, and updated `app.js`. All 10 tests passed.

---

## Prompt 3 — Transactional Bookings & Server Entrypoint (TDD)
> Build the ticket booking and cancellation workflow with strict concurrency and overbooking protection:
> 1. Write failing tests in `backend/tests/bookings.test.js` covering:
>    - Unauthenticated access rejected (`401`)
>    - Creating a booking locks seats, computes `totalPrice`, generates a `VR-...` reference, and decrements `seats_available`
>    - Double-booking a preset or previously booked seat returns `409 Conflict`
>    - Sold-out events return `409 Conflict`, and invalid/empty/over-limit (>6) seat selections return `400`
>    - `GET /api/bookings` returns only the authenticated user's bookings
>    - `PATCH /api/bookings/:id/cancel` verifies ownership (`403` for other users), prevents duplicate cancellation (`409`), marks status `cancelled`, and restores `seats_available`
> 2. Implement `bookingRepository.js` (using `BEGIN IMMEDIATE` SQLite transactions), `bookingService.js`, `bookingController.js`, `bookingRoutes.js`, and `src/server.js`.

### Outcome
- **RED:** `tests/bookings.test.js` failed with 5 failures (`404` before routes were registered).
- **GREEN:** Implemented transactional `BookingRepository`, `BookingService`, `BookingController`, `bookingRoutes`, wired into `app.js`, and added `server.js` (port `5000`, file-backed SQLite at `backend/data/velvet-reel.sqlite`). All 4 test suites (15 tests) passed.
