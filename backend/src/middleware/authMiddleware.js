const AppError = require('../models/AppError');
const { verifyJwt } = require('../utils/security');

/**
 * Middleware factory verifying Bearer JWT tokens against userRepository.
 */
function createAuthMiddleware(userRepository) {
  function authenticate(req, _res, next) {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      return next(new AppError('Authentication required.', 401));
    }

    const payload = verifyJwt(token);
    if (!payload || !payload.sub) {
      return next(new AppError('Invalid or expired authentication token.', 401));
    }

    const user = userRepository.findById(payload.sub);
    if (!user) {
      return next(new AppError('Authenticated user no longer exists.', 401));
    }

    req.user = user;
    return next();
  }

  function requireRole(...roles) {
    return (req, _res, next) => {
      if (!req.user) {
        return next(new AppError('Authentication required.', 401));
      }
      if (!roles.includes(req.user.role)) {
        return next(new AppError('You do not have permission to perform this action.', 403));
      }
      return next();
    };
  }

  return { authenticate, requireRole };
}

module.exports = { createAuthMiddleware };
