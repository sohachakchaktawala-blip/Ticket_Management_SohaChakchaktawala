/**
 * HTTP request handlers for ticket booking endpoints.
 */
class BookingController {
  constructor(bookingService) {
    this.bookingService = bookingService;
  }

  listMine = (req, res, next) => {
    try {
      const bookings = this.bookingService.listUserBookings(req.user.id);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  };

  create = (req, res, next) => {
    try {
      const { eventId, seats, tickets, paymentMethod, paymentDetails } = req.body || {};
      const result = this.bookingService.createBooking({
        userId: req.user.id,
        eventId,
        seats,
        tickets,
        paymentMethod,
        paymentDetails,
      });
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  bookEvent = (req, res, next) => {
    try {
      const { seats, tickets, paymentMethod, paymentDetails } = req.body || {};
      const result = this.bookingService.createBooking({
        userId: req.user.id,
        eventId: req.params.id,
        seats,
        tickets,
        paymentMethod,
        paymentDetails,
      });
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  cancel = (req, res, next) => {
    try {
      const { refundMethod, bankDetails } = req.body || {};
      const result = this.bookingService.cancelBooking({
        bookingId: req.params.id,
        requester: req.user,
        refundMethod,
        bankDetails,
      });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };
}

module.exports = BookingController;
