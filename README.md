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
│   │   ├── repositories/  # SQLite persistence & transactional seat locking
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

## Key API Endpoints
- `GET /api/health` — Service health check
- `POST /api/auth/register` — Register a `user` or `admin` account
- `POST /api/auth/login` — Authenticate and receive a JWT
- `GET /api/auth/me` — Fetch current authenticated user
- `GET /api/events` — List events (`?category=&search=`)
- `GET /api/events/:id` — Event details with live `occupied_seats`
- `POST /api/events` — Create event (`admin` only)
- `PATCH /api/events/:id` — Update event (`admin` only)
- `DELETE /api/events/:id` — Delete event (`admin` only)
- `GET /api/bookings` — List authenticated user's bookings
- `POST /api/bookings` — Atomically lock seats and create a booking
- `PATCH /api/bookings/:id/cancel` — Cancel booking and release seats
