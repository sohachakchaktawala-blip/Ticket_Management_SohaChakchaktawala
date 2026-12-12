const crypto = require('node:crypto');
const AppError = require('../models/AppError');

const MAP_ROWS = ['A', 'B', 'C', 'D'];
const MAP_COLS = [1, 2, 3, 4, 5, 6, 7, 8];

/**
 * Data access layer for ticket bookings with transactional seat locking and VelvetMoney wallet handling.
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

  createWithSeatLock({
    userId,
    eventId,
    seats,
    ticketCount,
    reference,
    paymentMethod = 'pay_at_venue',
    paymentStatus = 'pay_at_venue',
    paymentReference = null,
  }) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const event = this.eventRepository.findById(eventId);
      if (!event) {
        throw new AppError('Event not found.', 404);
      }

      if (event.date_time && new Date(event.date_time).getTime() <= Date.now()) {
        throw new AppError('Cannot book tickets for an event that has already started or passed.', 400);
      }

      const tickets = seats ? seats.length : ticketCount;
      if (event.seats_available < tickets) {
        throw new AppError('Not enough seats available for this event.', 409);
      }

      const occupied = new Set(event.occupied_seats || []);
      let assignedSeats = seats;

      if (assignedSeats) {
        const conflict = assignedSeats.find((seat) => occupied.has(seat));
        if (conflict) {
          throw new AppError(`Seat ${conflict} is already reserved.`, 409);
        }
      } else {
        assignedSeats = this._allocateSeats(tickets, occupied);
      }

      const totalPrice = Number((tickets * event.ticket_price).toFixed(2));

      if (paymentMethod === 'velvet_money') {
        const userRow = this.db
          .prepare('SELECT velvet_money_balance FROM users WHERE id = ?')
          .get(userId);
        const balance = userRow ? Number(userRow.velvet_money_balance || 0) : 0;
        if (balance < totalPrice) {
          throw new AppError(
            `Insufficient VelvetMoney balance (₹${balance.toFixed(2)} available, ₹${totalPrice.toFixed(2)} required).`,
            400
          );
        }
        this.db
          .prepare('UPDATE users SET velvet_money_balance = ROUND(velvet_money_balance - ?, 2) WHERE id = ?')
          .run(totalPrice, userId);
      }

      const now = new Date().toISOString();

      const insertResult = this.db
        .prepare(`
          INSERT INTO bookings (
            reference, user_id, event_id, seats_json, tickets, total_price,
            currency, payment_method, payment_status, payment_reference, status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'INR', ?, ?, ?, 'confirmed', ?)
        `)
        .run(
          reference,
          userId,
          eventId,
          JSON.stringify(assignedSeats),
          tickets,
          totalPrice,
          paymentMethod,
          paymentStatus,
          paymentReference,
          now
        );

      this.db
        .prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ?')
        .run(tickets, eventId);

      const userBalanceRow = this.db
        .prepare('SELECT velvet_money_balance FROM users WHERE id = ?')
        .get(userId);

      this.db.exec('COMMIT');

      return {
        booking: this.findById(Number(insertResult.lastInsertRowid)),
        event: this.eventRepository.findById(eventId),
        velvetMoneyBalance: userBalanceRow ? Number(userBalanceRow.velvet_money_balance) : 0,
      };
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  cancelWithSeatRelease({
    bookingId,
    requester,
    refundMethod = 'velvet_money',
    bankAccountLast4 = null,
  }) {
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

      const event = this.eventRepository.findById(row.event_id);
      if (event && event.date_time && new Date(event.date_time).getTime() <= Date.now()) {
        throw new AppError('Cannot cancel a booking after the event has started.', 400);
      }

      let finalRefundMethod = 'none';
      let refundStatus = 'not_applicable';
      let refundAmount = 0;
      let refundReference = null;
      let finalLast4 = null;

      if (row.payment_status === 'paid') {
        refundAmount = Number(row.total_price);
        finalRefundMethod = refundMethod;

        if (refundMethod === 'velvet_money') {
          refundStatus = 'credited';
          refundReference = `VM-INR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
          this.db
            .prepare(
              'UPDATE users SET velvet_money_balance = ROUND(velvet_money_balance + ?, 2) WHERE id = ?'
            )
            .run(refundAmount, row.user_id);
        } else {
          refundStatus = 'initiated';
          refundReference = `RFD-INR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
          finalLast4 = bankAccountLast4;
        }
      }

      this.db
        .prepare(`
          UPDATE bookings
          SET status = 'cancelled',
              refund_method = ?,
              refund_status = ?,
              refund_amount = ?,
              refund_reference = ?,
              refund_account_last4 = ?
          WHERE id = ?
        `)
        .run(
          finalRefundMethod,
          refundStatus,
          refundAmount,
          refundReference,
          finalLast4,
          bookingId
        );

      this.db
        .prepare(
          'UPDATE events SET seats_available = MIN(total_seats, seats_available + ?) WHERE id = ?'
        )
        .run(row.tickets, row.event_id);

      const userBalanceRow = this.db
        .prepare('SELECT velvet_money_balance FROM users WHERE id = ?')
        .get(row.user_id);

      this.db.exec('COMMIT');

      return {
        booking: this.findById(bookingId),
        event: this.eventRepository.findById(row.event_id),
        velvetMoneyBalance: userBalanceRow ? Number(userBalanceRow.velvet_money_balance) : 0,
      };
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  _allocateSeats(count, occupied) {
    const allocated = [];
    for (const row of MAP_ROWS) {
      for (const col of MAP_COLS) {
        const seatId = `${row}${col}`;
        if (!occupied.has(seatId)) {
          allocated.push(seatId);
          occupied.add(seatId);
          if (allocated.length === count) return allocated;
        }
      }
    }

    let overflowIndex = 1;
    while (allocated.length < count) {
      const seatId = `GA-${overflowIndex}`;
      overflowIndex += 1;
      if (!occupied.has(seatId)) {
        allocated.push(seatId);
        occupied.add(seatId);
      }
    }
    return allocated;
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
      currency: row.currency || 'INR',
      paymentMethod: row.payment_method || 'pay_at_venue',
      paymentStatus: row.payment_status || 'pay_at_venue',
      paymentReference: row.payment_reference || null,
      refundMethod: row.refund_method || null,
      refundStatus: row.refund_status || null,
      refundAmount: row.refund_amount ?? 0,
      refundReference: row.refund_reference || null,
      refundAccountLast4: row.refund_account_last4 || null,
      status: row.status,
      createdAt: row.created_at,
    };
  }
}

module.exports = BookingRepository;
