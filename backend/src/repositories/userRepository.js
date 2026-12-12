/**
 * Data access layer for users stored in SQLite.
 */
class UserRepository {
  constructor(db) {
    this.db = db;
  }

  findByEmail(email) {
    return this.db
      .prepare('SELECT id, email, password_hash, role, created_at FROM users WHERE email = ?')
      .get(email.toLowerCase());
  }

  findById(id) {
    return this.db
      .prepare('SELECT id, email, role, created_at FROM users WHERE id = ?')
      .get(id);
  }

  create({ email, passwordHash, role }) {
    const now = new Date().toISOString();
    const result = this.db
      .prepare('INSERT INTO users (email, password_hash, role, created_at) VALUES (?, ?, ?, ?)')
      .run(email.toLowerCase(), passwordHash, role, now);

    return this.findById(Number(result.lastInsertRowid));
  }
}

module.exports = UserRepository;
