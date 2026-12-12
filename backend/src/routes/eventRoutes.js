const express = require('express');

function createEventRoutes(eventController, authenticate, requireRole) {
  const router = express.Router();

  router.get('/', eventController.list);
  router.get('/:id', eventController.getById);
  router.post('/', authenticate, requireRole('admin'), eventController.create);
  router.patch('/:id', authenticate, requireRole('admin'), eventController.update);
  router.delete('/:id', authenticate, requireRole('admin'), eventController.remove);

  return router;
}

module.exports = createEventRoutes;
