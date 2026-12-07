import express, { type Request, type Response } from 'express';

import { signToken, verifyPassword, type Rol } from './auth.js';
import type { Db } from './db.js';

interface UsuarioRow {
  id: number;
  usuario: string;
  password_hash: string;
  rol: Rol;
  cooperativa_id: number | null;
}

interface LoginBody {
  usuario: string;
  password: string;
}

function isLoginBody(body: unknown): body is LoginBody {
  if (typeof body !== 'object' || body === null) {
    return false;
  }
  const { usuario, password } = body as Record<string, unknown>;
  return (
    typeof usuario === 'string' &&
    usuario.trim().length > 0 &&
    typeof password === 'string' &&
    password.length > 0
  );
}

function findUserByUsuario(db: Db, usuario: string): UsuarioRow | undefined {
  const statement = db.prepare(
    'SELECT id, usuario, password_hash, rol, cooperativa_id FROM usuarios WHERE usuario = ?'
  );
  return statement.get(usuario) as UsuarioRow | undefined;
}

export function createApp(db: Db): express.Express {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  app.post('/auth/login', (req: Request, res: Response) => {
    const body: unknown = req.body;
    if (!isLoginBody(body)) {
      res.status(400).json({ codigo: 400, mensaje: 'Usuario y contraseña son obligatorios' });
      return;
    }

    const user = findUserByUsuario(db, body.usuario);
    if (user === undefined || !verifyPassword(body.password, user.password_hash)) {
      res.status(401).json({ codigo: 401, mensaje: 'Credenciales inválidas' });
      return;
    }

    const token = signToken({ id: user.id, rol: user.rol });
    res.status(200).json({ token, rol: user.rol });
  });

  return app;
}
