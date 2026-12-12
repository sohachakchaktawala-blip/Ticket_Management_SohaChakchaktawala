const express = require('express');

function createEventRoutes(eventController, authenticate, requireRole, bookingController) {
  const router = express.Router();

  router.get('/', eventController.list);
  router.get('/search', eventController.list);
  router.get('/:id', eventController.getById);

  router.post('/', authenticate, requireRole('admin'), eventController.create);
  router.put('/:id', authenticate, requireRole('admin'), eventController.update);
  router.patch('/:id', authenticate, requireRole('admin'), eventController.update);
  router.post('/:id/add-seats', authenticate, requireRole('admin'), eventController.addSeats);
  router.delete('/:id', authenticate, requireRole('admin'), eventController.remove);

  if (bookingController) {
    router.post('/:id/book', authenticate, bookingController.bookEvent);
  }

  return router;
}

module.exports = createEventRoutes;
