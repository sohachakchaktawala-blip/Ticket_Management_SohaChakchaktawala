const express = require('express');
const { initializeDatabase } = require('./config/database');
const UserRepository = require('./repositories/userRepository');
const EventRepository = require('./repositories/eventRepository');
const BookingRepository = require('./repositories/bookingRepository');
const AuthService = require('./services/authService');
const EventService = require('./services/eventService');
const BookingService = require('./services/bookingService');
const AuthController = require('./controllers/authController');
const EventController = require('./controllers/eventController');
const BookingController = require('./controllers/bookingController');
const { createAuthMiddleware } = require('./middleware/authMiddleware');
const errorMiddleware = require('./middleware/errorMiddleware');
const createAuthRoutes = require('./routes/authRoutes');
const createEventRoutes = require('./routes/eventRoutes');
const createBookingRoutes = require('./routes/bookingRoutes');

/**
 * Application factory composing repositories, services, controllers, and routes.
 */
function createApp({ dbPath = ':memory:', seed = true } = {}) {
  const db = initializeDatabase({ dbPath, seed });
  const app = express();

  app.locals.db = db;
  app.use(express.json());

  // Composition Root
  const userRepository = new UserRepository(db);
  const eventRepository = new EventRepository(db);
  const bookingRepository = new BookingRepository(db, eventRepository);

  const authService = new AuthService(userRepository);
  const eventService = new EventService(eventRepository);
  const bookingService = new BookingService(bookingRepository);

  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);
  const bookingController = new BookingController(bookingService);

  const { authenticate, requireRole } = createAuthMiddleware(userRepository);

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'event-ticket-booking-api',
    });
  });

  app.use('/api/auth', createAuthRoutes(authController, authenticate));
  app.use('/api/events', createEventRoutes(eventController, authenticate, requireRole, bookingController));
  app.use('/api/bookings', createBookingRoutes(bookingController, authenticate));

  app.use(errorMiddleware);

  return app;
}

const defaultApp = createApp({ dbPath: ':memory:', seed: true });
defaultApp.createApp = createApp;

module.exports = defaultApp;
