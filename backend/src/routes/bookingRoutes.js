const express = require('express');

function createBookingRoutes(bookingController, authenticate) {
  const router = express.Router();

  router.use(authenticate);
  router.get('/', bookingController.listMine);
  router.get('/me', bookingController.listMine);
  router.post('/', bookingController.create);
  router.patch('/:id/cancel', bookingController.cancel);
  router.post('/:id/cancel', bookingController.cancel);

  return router;
}

module.exports = createBookingRoutes;
