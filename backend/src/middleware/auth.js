import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../config/db.js';
import { mapAdmin } from '../db/mappers.js';

export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function signAdminToken(admin) {
  if (!env.jwtSecret) {
    throw new AppError('Server JWT_SECRET is not configured.', 500, 'AUTH_MISCONFIGURED');
  }
  const id = admin.id || admin._id;
  return jwt.sign(
    {
      sub: String(id),
      email: admin.email,
      role: admin.role
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export async function requireAdmin(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError('Authentication token missing.', 401, 'UNAUTHORIZED'));
    }
    if (!env.jwtSecret) {
      return next(new AppError('Server JWT configuration missing.', 500, 'AUTH_MISCONFIGURED'));
    }

    const payload = jwt.verify(token, env.jwtSecret);
    const result = await query('SELECT * FROM admins WHERE id = $1 LIMIT 1', [payload.sub]);
    const admin = mapAdmin(result.rows[0]);
    if (!admin || !admin.isActive) {
      return next(new AppError('Admin account not found or inactive.', 401, 'UNAUTHORIZED'));
    }

    req.admin = admin;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid or expired session token.', 401, 'INVALID_TOKEN'));
    }
    return next(err);
  }
}

export function requireRole(allowedRoles = ['owner', 'manager']) {
  return (req, _res, next) => {
    if (!req.admin) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.admin.role)) {
      return next(new AppError('Insufficient permissions for this action.', 403, 'FORBIDDEN'));
    }
    return next();
  };
}
