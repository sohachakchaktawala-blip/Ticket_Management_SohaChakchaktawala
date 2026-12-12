const crypto = require('node:crypto');
const AppError = require('../models/AppError');

const SEAT_REGEX = /^[A-Z]\d{1,2}$/;
const UPI_REGEX = /^[\w.\-]{2,}@[a-zA-Z]{2,}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const MAX_SEATS_PER_BOOKING = 6;
const ALLOWED_PAYMENT_METHODS = new Set(['pay_at_venue', 'upi', 'card', 'velvet_money']);
const ALLOWED_REFUND_METHODS = new Set(['velvet_money', 'bank_account']);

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

  createBooking({
    userId,
    eventId,
    seats,
    tickets,
    paymentMethod = 'pay_at_venue',
    paymentDetails = {},
  }) {
    const parsedEventId = Number(eventId);
    if (!Number.isInteger(parsedEventId) || parsedEventId <= 0) {
      throw new AppError('A valid eventId is required.', 400);
    }

    let normalizedSeats = null;
    let ticketCount = null;

    if (seats !== undefined) {
      if (!Array.isArray(seats) || seats.length === 0) {
        throw new AppError('Please select at least one seat.', 400);
      }

      if (seats.length > MAX_SEATS_PER_BOOKING) {
        throw new AppError(`You can book at most ${MAX_SEATS_PER_BOOKING} seats per order.`, 400);
      }

      normalizedSeats = seats.map((s) => String(s).trim().toUpperCase());
      if (normalizedSeats.some((s) => !SEAT_REGEX.test(s))) {
        throw new AppError('One or more selected seat codes are invalid.', 400);
      }

      if (new Set(normalizedSeats).size !== normalizedSeats.length) {
        throw new AppError('Duplicate seat selections are not allowed.', 400);
      }
      ticketCount = normalizedSeats.length;
    } else if (tickets !== undefined) {
      const parsedTickets = Number(tickets);
      if (!Number.isInteger(parsedTickets) || parsedTickets < 1) {
        throw new AppError('tickets must be a whole integer >= 1.', 400);
      }
      ticketCount = parsedTickets;
    } else {
      throw new AppError('Please select seats or specify a valid ticket count.', 400);
    }

    const { cleanMethod, paymentStatus, paymentReference } = this._resolvePayment(
      paymentMethod,
      paymentDetails
    );

    const reference = `VR-2026-${crypto.randomInt(1000, 9999)}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    return this.bookingRepository.createWithSeatLock({
      userId,
      eventId: parsedEventId,
      seats: normalizedSeats,
      ticketCount,
      reference,
      paymentMethod: cleanMethod,
      paymentStatus,
      paymentReference,
    });
  }

  _resolvePayment(paymentMethod, paymentDetails) {
    const cleanMethod = String(paymentMethod || 'pay_at_venue').trim().toLowerCase();
    if (!ALLOWED_PAYMENT_METHODS.has(cleanMethod)) {
      throw new AppError(
        'Unsupported payment method. Use pay_at_venue, upi, card, or velvet_money.',
        400
      );
    }

    if (cleanMethod === 'pay_at_venue') {
      return {
        cleanMethod,
        paymentStatus: 'pay_at_venue',
        paymentReference: null,
      };
    }

    if (cleanMethod === 'velvet_money') {
      return {
        cleanMethod,
        paymentStatus: 'paid',
        paymentReference: `PAY-VM-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      };
    }

    if (cleanMethod === 'upi') {
      const upiId = String((paymentDetails && paymentDetails.upiId) || '').trim();
      if (!UPI_REGEX.test(upiId)) {
        throw new AppError('Please enter a valid UPI ID (e.g., name@okaxis).', 400);
      }
    }

    if (cleanMethod === 'card') {
      const digits = String((paymentDetails && paymentDetails.cardNumber) || '').replace(/[\s-]/g, '');
      const expiry = String((paymentDetails && paymentDetails.expiry) || '').trim();
      const cvv = String((paymentDetails && paymentDetails.cvv) || '').trim();
      if (!/^\d{12,19}$/.test(digits) || !/^\d{2}\/\d{2}$/.test(expiry) || !/^\d{3,4}$/.test(cvv)) {
        throw new AppError('Please provide valid card number, MM/YY expiry, and CVV.', 400);
      }
    }

    const paymentReference = `PAY-INR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    return {
      cleanMethod,
      paymentStatus: 'paid',
      paymentReference,
    };
  }

  cancelBooking({
    bookingId,
    requester,
    refundMethod = 'velvet_money',
    bankDetails = {},
  }) {
    const parsedId = Number(bookingId);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      throw new AppError('Invalid booking ID.', 400);
    }

    const cleanRefundMethod = String(refundMethod || 'velvet_money').trim().toLowerCase();
    if (!ALLOWED_REFUND_METHODS.has(cleanRefundMethod)) {
      throw new AppError(
        'Invalid refund method. Choose velvet_money or bank_account.',
        400
      );
    }

    let bankAccountLast4 = null;
    if (cleanRefundMethod === 'bank_account') {
      const holder = String((bankDetails && bankDetails.accountHolder) || '').trim();
      const accDigits = String((bankDetails && bankDetails.accountNumber) || '').replace(/\s+/g, '');
      const ifsc = String((bankDetails && bankDetails.ifsc) || '').trim().toUpperCase();

      if (holder.length < 2 || !/^\d{9,18}$/.test(accDigits) || !IFSC_REGEX.test(ifsc)) {
        throw new AppError(
          'Please provide valid Account Holder Name, 9-18 digit Account Number, and IFSC code.',
          400
        );
      }
      bankAccountLast4 = accDigits.slice(-4);
    }

    return this.bookingRepository.cancelWithSeatRelease({
      bookingId: parsedId,
      requester,
      refundMethod: cleanRefundMethod,
      bankAccountLast4,
    });
  }
}

module.exports = BookingService;
