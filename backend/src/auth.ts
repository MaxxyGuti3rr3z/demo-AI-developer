import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export type Rol = 'cooperativa' | 'comprador';

export interface TokenPayload {
  id: number;
  rol: Rol;
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret === undefined || secret.length === 0) {
    throw new Error('JWT_SECRET no está definido');
  }
  return secret;
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '8h' });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (typeof decoded === 'string') {
      return null;
    }
    const payload = decoded as Record<string, unknown>;
    const { id, rol } = payload;
    if (typeof id !== 'number') {
      return null;
    }
    if (rol !== 'cooperativa' && rol !== 'comprador') {
      return null;
    }
    return { id, rol };
  } catch {
    return null;
  }
}

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}
