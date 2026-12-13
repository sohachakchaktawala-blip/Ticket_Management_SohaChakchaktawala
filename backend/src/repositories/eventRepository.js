/**
 * Data access layer for events and their occupied seat sets.
 */
class EventRepository {
  constructor(db) {
    this.db = db;
  }

  findAll({
    category,
    search,
    name,
    venue,
    min_price,
    max_price,
    start_date,
    end_date,
    include_past,
  } = {}) {
    const clauses = [];
    const params = [];

    // Default to upcoming events unless explicitly searching by date range or requesting past events.
    if (
      String(include_past).toLowerCase() !== 'true' &&
      !start_date &&
      !end_date
    ) {
      clauses.push('date_time > ?');
      params.push(new Date().toISOString());
    }

    if (category && category !== 'all') {
      clauses.push('LOWER(category) = ?');
      params.push(String(category).toLowerCase());
    }

    if (search && String(search).trim()) {
      clauses.push('(LOWER(name) LIKE ? OR LOWER(venue) LIKE ?)');
      const term = `%${String(search).trim().toLowerCase()}%`;
      params.push(term, term);
    }

    if (name && String(name).trim()) {
      clauses.push('LOWER(name) LIKE ?');
      params.push(`%${String(name).trim().toLowerCase()}%`);
    }

    if (venue && String(venue).trim()) {
      clauses.push('LOWER(venue) LIKE ?');
      params.push(`%${String(venue).trim().toLowerCase()}%`);
    }

    if (min_price !== undefined && min_price !== '') {
      const min = Number(min_price);
      if (Number.isFinite(min)) {
        clauses.push('ticket_price >= ?');
        params.push(min);
      }
    }

    if (max_price !== undefined && max_price !== '') {
      const max = Number(max_price);
      if (Number.isFinite(max)) {
        clauses.push('ticket_price <= ?');
        params.push(max);
      }
    }

    if (start_date && String(start_date).trim()) {
      clauses.push('date_time >= ?');
      params.push(String(start_date).trim());
    }

    if (end_date && String(end_date).trim()) {
      clauses.push('date_time <= ?');
      params.push(String(end_date).trim());
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${where} ORDER BY id ASC`)
      .all(...params);

    return rows.map((row) => this._hydrateEvent(row));
  }

  findById(id) {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id);
    if (!row) return null;
    return this._hydrateEvent(row);
  }

  findByEventCode(eventCode) {
    const row = this.db
      .prepare('SELECT * FROM events WHERE UPPER(event_code) = UPPER(?)')
      .get(eventCode);
    if (!row) return null;
    return this._hydrateEvent(row);
  }

  create(data) {
    const now = new Date().toISOString();
    const result = this.db
      .prepare(`
        INSERT INTO events (
          event_code, name, venue, category, format, duration,
          display_date, date_time, ticket_price, total_seats, seats_available,
          image, preset_occupied_seats, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        data.event_code,
        data.name,
        data.venue,
        data.category,
        data.format,
        data.duration,
        data.display_date,
        data.date_time,
        data.ticket_price,
        data.total_seats,
        data.seats_available,
        data.image,
        JSON.stringify(data.preset_occupied_seats || []),
        now
      );

    return this.findById(Number(result.lastInsertRowid));
  }

  update(id, fields) {
    const existing = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id);
    if (!existing) return null;

    const allowed = [
      'event_code',
      'name',
      'venue',
      'category',
      'format',
      'duration',
      'display_date',
      'date_time',
      'ticket_price',
      'total_seats',
      'seats_available',
      'image',
    ];
    const updates = [];
    const params = [];

    for (const key of allowed) {
      if (fields[key] !== undefined) {
        updates.push(`${key} = ?`);
        params.push(fields[key]);
      }
    }

    if (updates.length === 0) {
      return this._hydrateEvent(existing);
    }

    params.push(id);
    this.db.prepare(`UPDATE events SET ${updates.join(', ')} WHERE id = ?`).run(...params);
    return this.findById(id);
  }

  addSeats(id, seatsToAdd) {
    this.db
      .prepare(
        'UPDATE events SET total_seats = total_seats + ?, seats_available = seats_available + ? WHERE id = ?'
      )
      .run(seatsToAdd, seatsToAdd, id);
    return this.findById(id);
  }

  delete(id) {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return result.changes > 0;
  }

  _getConfirmedBookedSeats(eventId) {
    const rows = this.db
      .prepare("SELECT seats_json FROM bookings WHERE event_id = ? AND status = 'confirmed'")
      .all(eventId);

    const seats = [];
    for (const row of rows) {
      try {
        const parsed = JSON.parse(row.seats_json);
        if (Array.isArray(parsed)) seats.push(...parsed);
      } catch {
        // Ignore malformed legacy rows
      }
    }
    return seats;
  }

  _hydrateEvent(row) {
    let preset = [];
    try {
      preset = JSON.parse(row.preset_occupied_seats || '[]');
    } catch {
      preset = [];
    }
    const booked = this._getConfirmedBookedSeats(row.id);
    const occupiedSet = new Set([...preset, ...booked]);

    const { preset_occupied_seats: _ignored, ...rest } = row;
    return {
      ...rest,
      currency: 'INR',
      occupied_seats: Array.from(occupiedSet),
    };
  }
}

module.exports = EventRepository;
