/**
 * HTTP request handlers for event catalog and admin management routes.
 */
class EventController {
  constructor(eventService) {
    this.eventService = eventService;
  }

  list = (req, res, next) => {
    try {
      const events = this.eventService.listEvents({
        category: req.query.category,
        search: req.query.search,
      });
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  getById = (req, res, next) => {
    try {
      const event = this.eventService.getEventById(req.params.id);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  create = (req, res, next) => {
    try {
      const event = this.eventService.createEvent(req.body || {});
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  };

  update = (req, res, next) => {
    try {
      const event = this.eventService.updateEvent(req.params.id, req.body || {});
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  remove = (req, res, next) => {
    try {
      const result = this.eventService.deleteEvent(req.params.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };
}

module.exports = EventController;
