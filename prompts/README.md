# AI Session Logs

This directory documents the prompts, architectural decisions, and Test-Driven Development (Red-Green-Refactor) cycles used to build the **Velvet & Reel — Event Ticket Booking System**.

## Session Index
1. [Session 01 — Backend Architecture & TDD Cycles](./session-01-backend-tdd.md)
   - Project scaffolding & health check (`RED` -> `GREEN`)
   - SQLite schema & Clean Architecture composition root
   - Authentication (`register`, `login`, `me`) & Role-Based Access Control (`user` / `admin`)
   - Events catalog & admin CRUD endpoints
   - Transactional seat-locking & booking cancellation
2. [Session 02 — Frontend UI Integration & End-to-End Verification](./session-02-frontend-integration-and-verification.md)
   - React + Tailwind + Three.js (`HolographicTicket3D`) frontend
   - API client integration (`Auth`, `Events`, `BookingModal`, `MyBookingsView`, `AdminEventModal`)
   - Live dev server verification and browser UI testing
