const AppError = require('../models/AppError');

const DEFAULT_IMAGES = {
  cinema: '/images/cinema-premiere.jpg',
  soundtrack: '/images/vinyl-espresso.jpg',
  'pop expo': '/images/pop-archive.jpg',
};

/**
 * Business logic for listing, searching, creating, updating, and deleting events.
 */
class EventService {
  constructor(eventRepository) {
    this.eventRepository = eventRepository;
  }

  listEvents(filters = {}) {
    return this.eventRepository.findAll(filters);
  }

  getEventById(id) {
    const numId = Number(id);
    if (!Number.isInteger(numId) || numId <= 0) {
      throw new AppError('Invalid event ID.', 400);
    }

    const event = this.eventRepository.findById(numId);
    if (!event) {
      throw new AppError('Event not found.', 404);
    }
    return event;
  }

  createEvent(payload) {
    const {
      event_code,
      name,
      venue,
      category = 'cinema',
      format = '35MM',
      duration = '2h 00m',
      display_date,
      date_time,
      ticket_price,
      total_seats,
      seats_available,
      image,
    } = payload || {};

    if (!name || !String(name).trim() || !venue || !String(venue).trim() || (!display_date && !date_time)) {
      throw new AppError('Event name, venue, and date are required.', 400);
    }

    const price = Number(ticket_price);
    const total = Number(total_seats);
    if (!Number.isFinite(price) || price < 0) {
      throw new AppError('ticket_price must be a valid non-negative number.', 400);
    }
    if (!Number.isInteger(total) || total <= 0) {
      throw new AppError('total_seats must be a positive integer.', 400);
    }

    const available = seats_available !== undefined ? Number(seats_available) : total;
    if (!Number.isInteger(available) || available < 0 || available > total) {
      throw new AppError('seats_available must be between 0 and total_seats.', 400);
    }

    const cleanCategory = String(category).trim().toLowerCase();
    const generatedCode =
      event_code && String(event_code).trim()
        ? String(event_code).trim().toUpperCase()
        : `EVT-${Date.now().toString(36).toUpperCase()}`;

    if (this.eventRepository.findByEventCode(generatedCode)) {
      throw new AppError(`Event code "${generatedCode}" already exists.`, 409);
    }

    const isoDateTime = this._resolveDateTime(date_time, display_date);
    const readableDate =
      display_date && String(display_date).trim()
        ? String(display_date).trim()
        : new Date(isoDateTime).toLocaleString('en-US', {
            month: 'short',
            day: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          });

    return this.eventRepository.create({
      event_code: generatedCode,
      name: String(name).trim(),
      venue: String(venue).trim(),
      category: cleanCategory,
      format: String(format).trim().toUpperCase(),
      duration: String(duration).trim(),
      display_date: readableDate,
      date_time: isoDateTime,
      ticket_price: price,
      total_seats: total,
      seats_available: available,
      image: image || DEFAULT_IMAGES[cleanCategory] || '/images/rooftop-cinema.jpg',
      preset_occupied_seats: [],
    });
  }

  updateEvent(id, payload) {
    const existing = this.getEventById(id);

    const nextFields = {};
    if (payload.event_code !== undefined) {
      const code = String(payload.event_code).trim().toUpperCase();
      if (!code) {
        throw new AppError('event_code cannot be empty.', 400);
      }
      const conflict = this.eventRepository.findByEventCode(code);
      if (conflict && conflict.id !== existing.id) {
        throw new AppError(`Event code "${code}" already exists.`, 409);
      }
      nextFields.event_code = code;
    }

    if (payload.name !== undefined) nextFields.name = String(payload.name).trim();
    if (payload.venue !== undefined) nextFields.venue = String(payload.venue).trim();
    if (payload.category !== undefined) {
      nextFields.category = String(payload.category).trim().toLowerCase();
    }
    if (payload.format !== undefined) nextFields.format = String(payload.format).trim().toUpperCase();
    if (payload.duration !== undefined) nextFields.duration = String(payload.duration).trim();
    if (payload.display_date !== undefined) {
      nextFields.display_date = String(payload.display_date).trim();
    }
    if (payload.date_time !== undefined) {
      nextFields.date_time = this._resolveDateTime(payload.date_time, existing.display_date);
    }
    if (payload.ticket_price !== undefined) {
      const price = Number(payload.ticket_price);
      if (!Number.isFinite(price) || price < 0) {
        throw new AppError('ticket_price must be a valid non-negative number.', 400);
      }
      nextFields.ticket_price = price;
    }
    if (payload.total_seats !== undefined) {
      const total = Number(payload.total_seats);
      if (!Number.isInteger(total) || total <= 0) {
        throw new AppError('total_seats must be a positive integer.', 400);
      }
      if (payload.seats_available === undefined && total < existing.seats_available) {
        throw new AppError('total_seats cannot be less than current seats_available.', 400);
      }
      nextFields.total_seats = total;
    }
    if (payload.seats_available !== undefined) {
      const maxSeats = nextFields.total_seats ?? existing.total_seats;
      const avail = Number(payload.seats_available);
      if (!Number.isInteger(avail) || avail < 0 || avail > maxSeats) {
        throw new AppError('seats_available must be between 0 and total_seats.', 400);
      }
      nextFields.seats_available = avail;
    }

    return this.eventRepository.update(existing.id, nextFields);
  }

  addSeats(id, seats) {
    const existing = this.getEventById(id);
    const count = Number(seats);
    if (!Number.isInteger(count) || count <= 0) {
      throw new AppError('seats must be a positive whole integer.', 400);
    }

    return this.eventRepository.addSeats(existing.id, count);
  }

  deleteEvent(id) {
    const existing = this.getEventById(id);
    this.eventRepository.delete(existing.id);
    return { deleted: true, id: existing.id };
  }

  _resolveDateTime(dateTimeInput, displayDateFallback) {
    if (dateTimeInput !== undefined && String(dateTimeInput).trim()) {
      const parsed = new Date(String(dateTimeInput).trim());
      if (Number.isNaN(parsed.getTime())) {
        throw new AppError('date_time must be a valid ISO date string.', 400);
      }
      return parsed.toISOString();
    }

    if (displayDateFallback) {
      const cleaned = String(displayDateFallback).replace('•', '');
      const parsed = new Date(cleaned);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed.toISOString();
      }
    }

    return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  }
}

module.exports = EventService;
