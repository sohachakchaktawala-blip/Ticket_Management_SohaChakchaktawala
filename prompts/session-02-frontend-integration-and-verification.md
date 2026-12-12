# Session 02 — Frontend UI Integration & End-to-End Verification

## Prompt 1 — Velvet & Reel UI Prototype
> Build a refined cinema and pop-culture ticket booking UI ("Velvet & Reel") in React + Vite + Tailwind CSS + Framer Motion + Three.js (`@react-three/fiber` and `@react-three/drei`) featuring:
> - An interactive 3D holographic collector pass (`HolographicTicket3D.jsx`) in the hero section that tilts with cursor movement and flips on click
> - Event catalog with live search, category pills (`all`, `cinema`, `soundtrack`, `pop expo`), seat availability progress bars, and `EventCard` items
> - Interactive auditorium seat-picker modal (`BookingModal.jsx`)
> - `MyBookingsView.jsx` for reviewing confirmed passes and cancelling bookings
> - Sign In / Register modal supporting `user` and `admin` roles

---

## Prompt 2 — Full-Stack API Integration & Live Verification
> Connect every frontend feature to the real Express + SQLite backend APIs (proxied via Vite `/api` -> `http://localhost:5000`) and ensure every workflow operates end-to-end:
> 1. Create `frontend/src/api/client.js` managing JWT persistence in `localStorage` and `Authorization: Bearer` headers.
> 2. Wire `App.jsx` to fetch events (`GET /api/events`), restore sessions (`GET /api/auth/me`), authenticate (`POST /api/auth/login`, `POST /api/auth/register`) with inline error feedback, and load user bookings (`GET /api/bookings`).
> 3. Wire `BookingModal.jsx` to fetch live `occupied_seats` (`GET /api/events/:id`), prompt sign-in if unauthenticated, and persist bookings (`POST /api/bookings`).
> 4. Wire `MyBookingsView.jsx` to handle signed-out states cleanly and cancel reservations via `PATCH /api/bookings/:id/cancel`, updating event seat counts in real time.
> 5. Add `AdminEventModal.jsx` and admin delete controls on `EventCard.jsx` so users registered as `admin` can publish and remove events via `POST /api/events` and `DELETE /api/events/:id`.
> 6. Guard `HolographicTicket3D.jsx` against environments without WebGL (`isWebGLAvailable()` + `TicketErrorBoundary` + interactive CSS 3D fallback ticket) so the UI never crashes to a blank screen.
> 7. Verify backend Jest tests, frontend production build (`vite build`), and live UI flows in a browser.

---

## Prompt 3 — INR Currency & Payment Gateway / Pay on Event
> Convert all ticket pricing and display currency from USD (`$`) to Indian Rupees (`₹` / `INR`), and add checkout payment options:
> 1. Support both **Pay on Event** (`pay_at_venue`, displaying clear venue payment instructions) and an **INR Payment Gateway** (`upi` and `card` with validation and `PAY-INR-...` reference generation).
> 2. Persist `currency`, `payment_method`, `payment_status`, and `payment_reference` in SQLite and verify via Jest/Supertest TDD.
> 3. Display INR (`₹`) prices across the 3D ticket pass, event cards, admin modal, seat-picker checkout, and My Bookings status badges.
