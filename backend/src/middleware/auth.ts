import type { NextFunction, Request, Response } from 'express';

import { verifyToken, type Rol } from '../auth.js';

function getBearerToken(req: Request): string | undefined {
  const header = req.header('authorization');
  if (header === undefined) {
    return undefined;
  }
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || token === undefined || token.length === 0) {
    return undefined;
  }
  return token;
}

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const token = getBearerToken(req);
  if (token === undefined) {
    res.status(401).json({ codigo: 401, mensaje: 'Token requerido' });
    return;
  }

  const payload = verifyToken(token);
  if (payload === null) {
    res.status(401).json({ codigo: 401, mensaje: 'Token inválido' });
    return;
  }

  req.user = payload;
  next();
}

export function authorize(...roles: Rol[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (req.user === undefined) {
      res.status(401).json({ codigo: 401, mensaje: 'Token requerido' });
      return;
    }
    if (!roles.includes(req.user.rol)) {
      res.status(403).json({ codigo: 403, mensaje: 'Rol incorrecto' });
      return;
    }
    next();
  };
}
