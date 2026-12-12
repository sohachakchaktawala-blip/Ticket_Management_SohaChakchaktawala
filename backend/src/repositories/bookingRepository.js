const AppError = require('../models/AppError');

/**
 * Data access layer for ticket bookings with transactional seat locking.
 */
class BookingRepository {
  constructor(db, eventRepository) {
    this.db = db;
    this.eventRepository = eventRepository;
  }

  findByUserId(userId) {
    const rows = this.db
      .prepare('SELECT * FROM bookings WHERE user_id = ? ORDER BY id DESC')
      .all(userId);

    return rows.map((row) => this._hydrateBooking(row));
  }

  findById(id) {
    const row = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    if (!row) return null;
    return this._hydrateBooking(row);
  }

  createWithSeatLock({ userId, eventId, seats, reference }) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const event = this.eventRepository.findById(eventId);
      if (!event) {
        throw new AppError('Event not found.', 404);
      }

      const tickets = seats.length;
      if (event.seats_available < tickets) {
        throw new AppError('Not enough seats available for this event.', 409);
      }

      const occupied = new Set(event.occupied_seats || []);
      const conflict = seats.find((seat) => occupied.has(seat));
      if (conflict) {
        throw new AppError(`Seat ${conflict} is already reserved.`, 409);
      }

      const totalPrice = Number((tickets * event.ticket_price).toFixed(2));
      const now = new Date().toISOString();

      const insertResult = this.db
        .prepare(`
          INSERT INTO bookings (
            reference, user_id, event_id, seats_json, tickets, total_price, status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'confirmed', ?)
        `)
        .run(reference, userId, eventId, JSON.stringify(seats), tickets, totalPrice, now);

      this.db
        .prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ?')
        .run(tickets, eventId);

      this.db.exec('COMMIT');

      return {
        booking: this.findById(Number(insertResult.lastInsertRowid)),
        event: this.eventRepository.findById(eventId),
      };
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  cancelWithSeatRelease({ bookingId, requester }) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const row = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
      if (!row) {
        throw new AppError('Booking not found.', 404);
      }

      if (row.user_id !== requester.id && requester.role !== 'admin') {
        throw new AppError('You do not have permission to cancel this booking.', 403);
      }

      if (row.status === 'cancelled') {
        throw new AppError('Booking is already cancelled.', 409);
      }

      this.db
        .prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?")
        .run(bookingId);

      this.db
        .prepare(
          'UPDATE events SET seats_available = MIN(total_seats, seats_available + ?) WHERE id = ?'
        )
        .run(row.tickets, row.event_id);

      this.db.exec('COMMIT');

      return {
        booking: this.findById(bookingId),
        event: this.eventRepository.findById(row.event_id),
      };
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  _hydrateBooking(row) {
    let seats = [];
    try {
      seats = JSON.parse(row.seats_json || '[]');
    } catch {
      seats = [];
    }
    const event = this.eventRepository.findById(row.event_id);

    return {
      id: row.id,
      reference: row.reference,
      userId: row.user_id,
      eventId: row.event_id,
      event,
      seats,
      tickets: row.tickets,
      totalPrice: row.total_price,
      status: row.status,
      createdAt: row.created_at,
    };
  }
}

module.exports = BookingRepository;
