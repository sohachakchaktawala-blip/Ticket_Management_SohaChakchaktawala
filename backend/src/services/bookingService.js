const crypto = require('node:crypto');
const AppError = require('../models/AppError');

const SEAT_REGEX = /^[A-Z]\d{1,2}$/;
const MAX_SEATS_PER_BOOKING = 6;

/**
 * Business logic for creating, listing, and cancelling ticket bookings.
 */
class BookingService {
  constructor(bookingRepository) {
    this.bookingRepository = bookingRepository;
  }

  listUserBookings(userId) {
    return this.bookingRepository.findByUserId(userId);
  }

  createBooking({ userId, eventId, seats }) {
    const parsedEventId = Number(eventId);
    if (!Number.isInteger(parsedEventId) || parsedEventId <= 0) {
      throw new AppError('A valid eventId is required.', 400);
    }

    if (!Array.isArray(seats) || seats.length === 0) {
      throw new AppError('Please select at least one seat.', 400);
    }

    if (seats.length > MAX_SEATS_PER_BOOKING) {
      throw new AppError(`You can book at most ${MAX_SEATS_PER_BOOKING} seats per order.`, 400);
    }

    const normalizedSeats = seats.map((s) => String(s).trim().toUpperCase());
    if (normalizedSeats.some((s) => !SEAT_REGEX.test(s))) {
      throw new AppError('One or more selected seat codes are invalid.', 400);
    }

    if (new Set(normalizedSeats).size !== normalizedSeats.length) {
      throw new AppError('Duplicate seat selections are not allowed.', 400);
    }

    const reference = `VR-2026-${crypto.randomInt(1000, 9999)}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    return this.bookingRepository.createWithSeatLock({
      userId,
      eventId: parsedEventId,
      seats: normalizedSeats,
      reference,
    });
  }

  cancelBooking({ bookingId, requester }) {
    const parsedId = Number(bookingId);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      throw new AppError('Invalid booking ID.', 400);
    }

    return this.bookingRepository.cancelWithSeatRelease({
      bookingId: parsedId,
      requester,
    });
  }
}

module.exports = BookingService;
