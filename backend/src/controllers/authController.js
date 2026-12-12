/**
 * HTTP request handlers for authentication routes.
 */
class AuthController {
  constructor(authService) {
    this.authService = authService;
  }

  register = (req, res, next) => {
    try {
      const result = this.authService.register(req.body || {});
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  login = (req, res, next) => {
    try {
      const result = this.authService.login(req.body || {});
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  me = (req, res, next) => {
    try {
      const user = this.authService.getCurrentUser(req.user.id);
      res.status(200).json({ user });
    } catch (err) {
      next(err);
    }
  };
}

module.exports = AuthController;
