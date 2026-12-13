# Session 03 — Full-Stack Audit, Event Search/Seat Controls & VelvetMoney / Bank Refund Choice

## Prompt 1 — Full Feature Audit & End-to-End Parity
> Continue execution, and make sure each and every function works properly across backend and frontend.

### Actions & TDD Cycle
1. **RED (`backend/tests/events.test.js`, `backend/tests/bookings.test.js`):**
   - Added failing tests for duplicate `event_code` rejection (`409`) on create and update, `GET /api/events/search` (name, venue, category, price range, date range), `POST /api/events/:id/add-seats`, `POST /api/events/:id/book`, `GET /api/bookings/me`, `POST /api/bookings/:id/cancel`, and future `date_time` enforcement on booking and cancellation.
2. **GREEN:**
   - Added `date_time` schema column & migration in `backend/src/config/database.js`.
   - Added `findByEventCode`, `addSeats`, and multi-filter `findAll` in `EventRepository` + validation in `EventService`.
   - Added `/api/events/search`, `PUT /api/events/:id`, `POST /api/events/:id/add-seats`, `POST /api/events/:id/book`, `GET /api/bookings/me`, and `POST /api/bookings/:id/cancel`.
   - Updated `AdminEventModal.jsx`, `EventCard.jsx`, and `App.jsx` with price-range filters, event editing, and `+Seats` controls.

---

## Prompt 2 — Cancellation Refund Options (`VelvetMoney` Wallet vs `Bank Account`)
> When cancelling tickets, show the option to receive the refund either in a Bank Account or in VelvetMoney wallet, add necessary tests for it, and log the prompts in `prompts/`.

### Actions & TDD Cycle
1. **RED (`backend/tests/bookings.test.js`):**
   - Added failing tests verifying:
     - Cancelling a paid (`upi`/`card`) booking with `refundMethod: 'velvet_money'` credits `velvet_money_balance` immediately, generates a `VM-INR-...` reference, reflects in `GET /api/auth/me`, and lets the user spend `VelvetMoney` on subsequent bookings (rejecting insufficient balance with `400`).
     - Cancelling a paid booking with `refundMethod: 'bank_account'` validates Account Holder Name, 9–18 digit Account Number, and IFSC code (`400` on invalid input), initiates a `RFD-INR-...` refund, and stores masked `refundAccountLast4`.
     - Cancelling a `pay_at_venue` booking marks refund as `not_applicable` (`refundAmount: 0`, `refundMethod: 'none'`).
2. **GREEN:**
   - Added `velvet_money_balance` column to `users` and refund tracking columns (`refund_method`, `refund_status`, `refund_amount`, `refund_reference`, `refund_account_last4`) to `bookings` in `database.js`.
   - Implemented transactional `VelvetMoney` wallet crediting/debiting and bank refund validation in `BookingService` and `BookingRepository`.
   - Created `frontend/src/components/CancelRefundModal.jsx`, updated `MyBookingsView.jsx` with refund status badges, added `VelvetMoney` payment option in `BookingModal.jsx`, and added the live `VelvetMoney: ₹...` wallet pill in `App.jsx`.

---

## Prompt 3 — Dedicated Login / Register, Profile, Help & Logout Pages
> Add dedicated Login/Register, Logout, Profile (with VelvetMoney wallet & refund activity), and Help/FAQs pages with direct top navigation.

### Actions
- Created `frontend/src/components/AuthPageView.jsx` (dedicated Login & Register view with `Customer` / `Admin` role selection).
- Created `frontend/src/components/ProfileView.jsx` (user details, `VelvetMoney` wallet balance, booking stats, refund activity log, and Logout button).
- Created `frontend/src/components/HelpView.jsx` (Help Center & FAQs covering seat selection, INR payments, VelvetMoney vs Bank Account refunds, and Admin controls).
- Wired `Events`, `My Bookings`, `Profile`, `Help`, `Login / Register`, and `Logout` in `frontend/src/App.jsx`, verified production build (`vite build`), and verified every page and auth flow in the live browser.

---

## Prompt 4 — Complete Remaining Edge Cases, Filters & Documentation
> Complete all remaining incomplete items across backend, frontend, and documentation.

### Actions & TDD Cycle
1. **RED -> GREEN (`backend/tests/events.test.js`, `backend/src/services/eventService.js`):**
   - Added validation preventing `PUT/PATCH /api/events/:id` from lowering `total_seats` below `seats_available` (`400`) when `seats_available` is not updated alongside it.
2. **Frontend Completeness (`App.jsx`, `BookingModal.jsx`, `client.js`):**
   - Added Date Range (`startDate`, `endDate`) filters + Clear button and full category coverage (`concert`, `conference`, `sports`, `theatre`, `cinema`, `soundtrack`, `pop expo`).
   - Added overflow general-admission ticket quantity selector in `BookingModal.jsx` when all 32 visual map seats are taken while `seats_available > 0`, and disabled `VelvetMoney` checkout when wallet balance is insufficient.
3. **Documentation (`README.md`):**
   - Updated `README.md` with all endpoints, features, INR checkout options, refund choices, and UI pages.


