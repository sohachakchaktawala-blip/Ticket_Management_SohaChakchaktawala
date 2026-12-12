const AppError = require('../models/AppError');
const { hashPassword, verifyPassword, signJwt } = require('../utils/security');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_ROLES = new Set(['user', 'admin']);

/**
 * Business logic for user registration, login, and profile retrieval.
 */
class AuthService {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  register({ email, password, role = 'user' }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      throw new AppError('Please provide a valid email address.', 400);
    }

    if (!password || String(password).length < 6) {
      throw new AppError('Password must be at least 6 characters long.', 400);
    }

    const cleanRole = ALLOWED_ROLES.has(role) ? role : 'user';
    const existing = this.userRepository.findByEmail(cleanEmail);
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = hashPassword(String(password));
    const user = this.userRepository.create({
      email: cleanEmail,
      passwordHash,
      role: cleanRole,
    });

    const token = signJwt({ sub: user.id, email: user.email, role: user.role });
    return { token, user };
  }

  login({ email, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !password) {
      throw new AppError('Email and password are required.', 400);
    }

    const record = this.userRepository.findByEmail(cleanEmail);
    if (!record || !verifyPassword(String(password), record.password_hash)) {
      throw new AppError('Invalid email or password.', 401);
    }

    const user = {
      id: record.id,
      email: record.email,
      role: record.role,
      velvet_money_balance: record.velvet_money_balance ?? 0,
      created_at: record.created_at,
    };
    const token = signJwt({ sub: user.id, email: user.email, role: user.role });
    return { token, user };
  }

  getCurrentUser(userId) {
    const user = this.userRepository.findById(userId);
    if (!user) {
      throw new AppError('Authenticated user no longer exists.', 401);
    }
    return user;
  }
}

module.exports = AuthService;
