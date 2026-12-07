import express, { type Express } from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createApp } from './app.js';
import { hashPassword } from './auth.js';
import { createDatabase, type Db } from './db.js';
import { authenticate, authorize } from './middleware/auth.js';

process.env.JWT_SECRET = 'test-secret';

const COOPERATIVA_PASSWORD = 'cooperativa-pass';
const COMPRADOR_PASSWORD = 'comprador-pass';

let db: Db;
let cooperativaUserId: number;

beforeAll(() => {
  db = createDatabase();

  const cooperativa = db
    .prepare('INSERT INTO cooperativas (nombre) VALUES (?)')
    .run('Manos de la Quebrada');
  const cooperativaId = Number(cooperativa.lastInsertRowid);

  const insertUser = db.prepare(
    'INSERT INTO usuarios (usuario, password_hash, rol, cooperativa_id) VALUES (?, ?, ?, ?)'
  );

  cooperativaUserId = Number(
    insertUser.run('cooperativa', hashPassword(COOPERATIVA_PASSWORD), 'cooperativa', cooperativaId)
      .lastInsertRowid
  );
  insertUser.run('comprador', hashPassword(COMPRADOR_PASSWORD), 'comprador', null);
});

afterAll(() => {
  db.close();
});

function buildRoleApp(): Express {
  const app = express();
  app.use(express.json());
  app.get('/solo-cooperativa', authenticate, authorize('cooperativa'), (_req, res) => {
    res.status(200).json({ ok: true });
  });
  return app;
}

async function login(usuario: string, password: string): Promise<string> {
  const response = await request(createApp(db))
    .post('/auth/login')
    .send({ usuario, password });
  const body = response.body as { token: string };
  return body.token;
}

describe('POST /auth/login', () => {
  it('devuelve token y rol con credenciales válidas de cooperativa', async () => {
    const response = await request(createApp(db))
      .post('/auth/login')
      .send({ usuario: 'cooperativa', password: COOPERATIVA_PASSWORD });

    expect(response.status).toBe(200);
    const body = response.body as { token: string; rol: string };
    expect(body.rol).toBe('cooperativa');
    expect(typeof body.token).toBe('string');

    const decoded = jwt.verify(body.token, 'test-secret') as jwt.JwtPayload;
    expect(decoded.id).toBe(cooperativaUserId);
    expect(decoded.rol).toBe('cooperativa');
  });

  it('devuelve token y rol con credenciales válidas de comprador', async () => {
    const response = await request(createApp(db))
      .post('/auth/login')
      .send({ usuario: 'comprador', password: COMPRADOR_PASSWORD });

    expect(response.status).toBe(200);
    const body = response.body as { token: string; rol: string };
    expect(body.rol).toBe('comprador');

    const decoded = jwt.verify(body.token, 'test-secret') as jwt.JwtPayload;
    expect(decoded.rol).toBe('comprador');
  });

  it('responde 401 con contraseña incorrecta', async () => {
    const response = await request(createApp(db))
      .post('/auth/login')
      .send({ usuario: 'cooperativa', password: 'incorrecta' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ codigo: 401, mensaje: 'Credenciales inválidas' });
  });

  it('responde 401 con usuario inexistente', async () => {
    const response = await request(createApp(db))
      .post('/auth/login')
      .send({ usuario: 'fantasma', password: 'cualquiera' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ codigo: 401, mensaje: 'Credenciales inválidas' });
  });

  it('responde 400 si falta el usuario', async () => {
    const response = await request(createApp(db))
      .post('/auth/login')
      .send({ password: COOPERATIVA_PASSWORD });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      codigo: 400,
      mensaje: 'Usuario y contraseña son obligatorios',
    });
  });

  it('responde 400 si falta la contraseña', async () => {
    const response = await request(createApp(db)).post('/auth/login').send({ usuario: 'cooperativa' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      codigo: 400,
      mensaje: 'Usuario y contraseña son obligatorios',
    });
  });

  it('responde 400 con usuario vacío', async () => {
    const response = await request(createApp(db))
      .post('/auth/login')
      .send({ usuario: '   ', password: COOPERATIVA_PASSWORD });

    expect(response.status).toBe(400);
  });

  it('responde 400 con contraseña vacía', async () => {
    const response = await request(createApp(db))
      .post('/auth/login')
      .send({ usuario: 'cooperativa', password: '' });

    expect(response.status).toBe(400);
  });

  it('responde 400 si no hay cuerpo', async () => {
    const response = await request(createApp(db)).post('/auth/login');

    expect(response.status).toBe(400);
  });
});

describe('middleware de autenticación y rol', () => {
  const roleApp = buildRoleApp();

  it('responde 401 sin token', async () => {
    const response = await request(roleApp).get('/solo-cooperativa');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ codigo: 401, mensaje: 'Token requerido' });
  });

  it('responde 401 con token inválido', async () => {
    const response = await request(roleApp)
      .get('/solo-cooperativa')
      .set('Authorization', 'Bearer token-invalido');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ codigo: 401, mensaje: 'Token inválido' });
  });

  it('responde 401 con un esquema que no es Bearer', async () => {
    const response = await request(roleApp)
      .get('/solo-cooperativa')
      .set('Authorization', 'Basic abc');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ codigo: 401, mensaje: 'Token requerido' });
  });

  it('responde 403 con token de rol incorrecto', async () => {
    const token = await login('comprador', COMPRADOR_PASSWORD);
    const response = await request(roleApp)
      .get('/solo-cooperativa')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ codigo: 403, mensaje: 'Rol incorrecto' });
  });

  it('permite el acceso con el rol correcto', async () => {
    const token = await login('cooperativa', COOPERATIVA_PASSWORD);
    const response = await request(roleApp)
      .get('/solo-cooperativa')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
  });
});
