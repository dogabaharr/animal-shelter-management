// Who is calling? Every protected request must carry a valid login cookie.
import { userFromToken } from '../services/auth.service.js';
import { AppError } from '../utils/AppError.js';

export const COOKIE_NAME = 'shelter_token';

export async function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  const user = token ? await userFromToken(token) : null;
  if (!user) throw new AppError(401, 'Lütfen giriş yapın.');
  req.user = user;
  next();
}

// requireRole('admin'): only these roles may continue
export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw new AppError(403, 'Bu sayfayı görme yetkiniz yok.');
  next();
};
