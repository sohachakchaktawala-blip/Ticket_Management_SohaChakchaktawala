/**
 * Data access layer for events and their occupied seat sets.
 */
class EventRepository {
  constructor(db) {
    this.db = db;
  }

  findAll({ category, search } = {}) {
    const clauses = [];
    const params = [];

    if (category && category !== 'all') {
      clauses.push('LOWER(category) = ?');
      params.push(category.toLowerCase());
    }

    if (search && search.trim()) {
      clauses.push('(LOWER(name) LIKE ? OR LOWER(venue) LIKE ?)');
      const term = `%${search.trim().toLowerCase()}%`;
      params.push(term, term);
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

  create(data) {
    const now = new Date().toISOString();
    const result = this.db
      .prepare(`
        INSERT INTO events (
          event_code, name, venue, category, format, duration,
          display_date, ticket_price, total_seats, seats_available,
          image, preset_occupied_seats, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        data.event_code,
        data.name,
        data.venue,
        data.category,
        data.format,
        data.duration,
        data.display_date,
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
      'name',
      'venue',
      'category',
      'format',
      'duration',
      'display_date',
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
      occupied_seats: Array.from(occupiedSet),
    };
  }
}

module.exports = EventRepository;
