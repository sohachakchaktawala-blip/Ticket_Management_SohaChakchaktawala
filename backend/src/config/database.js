const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const SEED_EVENTS = [
  {
    event_code: 'MOV-35MM-01',
    name: 'Midnight 35mm: Velvet Dreams',
    venue: 'Grand Imperial Theatre',
    category: 'cinema',
    format: '35MM',
    duration: '2h 14m',
    display_date: 'Dec 28, 2026 • 9:00 PM',
    date_time: '2026-12-28T21:00:00.000Z',
    ticket_price: 450,
    total_seats: 120,
    seats_available: 28,
    image: '/images/cinema-premiere.jpg',
    preset_occupied_seats: JSON.stringify(['A3', 'A4', 'B5', 'B6', 'C2', 'C7']),
  },
  {
    event_code: 'POP-VNL-02',
    name: 'Film Score Vinyl & Espresso Night',
    venue: 'Velvet Needle Lounge',
    category: 'soundtrack',
    format: 'HI-FI',
    duration: '2h 00m',
    display_date: 'Dec 29, 2026 • 6:30 PM',
    date_time: '2026-12-29T18:30:00.000Z',
    ticket_price: 320,
    total_seats: 60,
    seats_available: 16,
    image: '/images/vinyl-espresso.jpg',
    preset_occupied_seats: JSON.stringify(['A2', 'B4', 'C6']),
  },
  {
    event_code: 'MOV-SKY-03',
    name: 'Skyline Rooftop Double-Bill',
    venue: 'Observatory Deck Cinema',
    category: 'cinema',
    format: '4K LASER',
    duration: '3h 10m',
    display_date: 'Jan 04, 2027 • 7:45 PM',
    date_time: '2027-01-04T19:45:00.000Z',
    ticket_price: 580,
    total_seats: 80,
    seats_available: 19,
    image: '/images/rooftop-cinema.jpg',
    preset_occupied_seats: JSON.stringify(['A5', 'B2', 'D4']),
  },
  {
    event_code: 'POP-ARC-04',
    name: 'Cult Film Poster & Comic Showcase',
    venue: 'Royal Arcade Vault',
    category: 'pop expo',
    format: 'EXHIBITION',
    duration: '4h 00m',
    display_date: 'Jan 11, 2027 • 5:00 PM',
    date_time: '2027-01-11T17:00:00.000Z',
    ticket_price: 380,
    total_seats: 90,
    seats_available: 0,
    image: '/images/pop-archive.jpg',
    preset_occupied_seats: JSON.stringify([]),
  },
];

/**
 * Initialize SQLite database schema and optional seed catalog.
 */
function initializeDatabase({ dbPath = ':memory:', seed = true } = {}) {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(path.resolve(dbPath));
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user', 'admin')),
      velvet_money_balance REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      venue TEXT NOT NULL,
      category TEXT NOT NULL,
      format TEXT NOT NULL,
      duration TEXT NOT NULL,
      display_date TEXT NOT NULL,
      date_time TEXT NOT NULL DEFAULT '2027-01-01T18:00:00.000Z',
      ticket_price REAL NOT NULL CHECK(ticket_price >= 0),
      total_seats INTEGER NOT NULL CHECK(total_seats > 0),
      seats_available INTEGER NOT NULL CHECK(seats_available >= 0),
      image TEXT NOT NULL,
      preset_occupied_seats TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT UNIQUE NOT NULL,
      user_id INTEGER NOT NULL,
      event_id INTEGER NOT NULL,
      seats_json TEXT NOT NULL,
      tickets INTEGER NOT NULL CHECK(tickets > 0),
      total_price REAL NOT NULL CHECK(total_price >= 0),
      currency TEXT NOT NULL DEFAULT 'INR',
      payment_method TEXT NOT NULL DEFAULT 'pay_at_venue',
      payment_status TEXT NOT NULL DEFAULT 'pay_at_venue',
      payment_reference TEXT,
      refund_method TEXT,
      refund_status TEXT,
      refund_amount REAL NOT NULL DEFAULT 0,
      refund_reference TEXT,
      refund_account_last4 TEXT,
      status TEXT NOT NULL CHECK(status IN ('confirmed', 'cancelled')),
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(event_id) REFERENCES events(id) ON DELETE CASCADE
    );
  `);

  ensureUserColumns(db);
  ensureEventColumns(db);
  ensureBookingPaymentColumns(db);

  if (seed) {
    seedEvents(db);
  }

  return db;
}

function ensureUserColumns(db) {
  const columns = new Set(
    db.prepare('PRAGMA table_info(users)').all().map((c) => c.name)
  );
  if (!columns.has('velvet_money_balance')) {
    db.exec('ALTER TABLE users ADD COLUMN velvet_money_balance REAL NOT NULL DEFAULT 0;');
  }
}

function ensureEventColumns(db) {
  const columns = new Set(
    db.prepare('PRAGMA table_info(events)').all().map((c) => c.name)
  );
  if (!columns.has('date_time')) {
    db.exec("ALTER TABLE events ADD COLUMN date_time TEXT NOT NULL DEFAULT '2027-01-01T18:00:00.000Z';");
  }
}

function ensureBookingPaymentColumns(db) {
  const columns = new Set(
    db.prepare('PRAGMA table_info(bookings)').all().map((c) => c.name)
  );
  if (!columns.has('currency')) {
    db.exec("ALTER TABLE bookings ADD COLUMN currency TEXT NOT NULL DEFAULT 'INR';");
  }
  if (!columns.has('payment_method')) {
    db.exec("ALTER TABLE bookings ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'pay_at_venue';");
  }
  if (!columns.has('payment_status')) {
    db.exec("ALTER TABLE bookings ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'pay_at_venue';");
  }
  if (!columns.has('payment_reference')) {
    db.exec('ALTER TABLE bookings ADD COLUMN payment_reference TEXT;');
  }
  if (!columns.has('refund_method')) {
    db.exec('ALTER TABLE bookings ADD COLUMN refund_method TEXT;');
  }
  if (!columns.has('refund_status')) {
    db.exec('ALTER TABLE bookings ADD COLUMN refund_status TEXT;');
  }
  if (!columns.has('refund_amount')) {
    db.exec('ALTER TABLE bookings ADD COLUMN refund_amount REAL NOT NULL DEFAULT 0;');
  }
  if (!columns.has('refund_reference')) {
    db.exec('ALTER TABLE bookings ADD COLUMN refund_reference TEXT;');
  }
  if (!columns.has('refund_account_last4')) {
    db.exec('ALTER TABLE bookings ADD COLUMN refund_account_last4 TEXT;');
  }
}

function seedEvents(db) {
  const row = db.prepare('SELECT COUNT(*) AS count FROM events').get();
  if (row.count > 0) return;

  const insert = db.prepare(`
    INSERT INTO events (
      event_code, name, venue, category, format, duration,
      display_date, date_time, ticket_price, total_seats, seats_available,
      image, preset_occupied_seats, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const now = new Date().toISOString();
  for (const ev of SEED_EVENTS) {
    insert.run(
      ev.event_code,
      ev.name,
      ev.venue,
      ev.category,
      ev.format,
      ev.duration,
      ev.display_date,
      ev.date_time,
      ev.ticket_price,
      ev.total_seats,
      ev.seats_available,
      ev.image,
      ev.preset_occupied_seats,
      now
    );
  }
}

module.exports = { initializeDatabase, SEED_EVENTS };
