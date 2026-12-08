import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from './app.js';
import { signToken } from './auth.js';
import { createDatabase } from './db.js';

process.env.JWT_SECRET = 'test-secret';

describe('manejo de errores', () => {
  it('POST /auth/login con body JSON malformado responde 400 con el esquema Error', async () => {
    const db = createDatabase();
    const app = createApp(db);

    const response = await request(app)
      .post('/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"usuario":');

    expect(response.status).toBe(400);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body).toEqual({ codigo: 400, mensaje: 'JSON inválido' });

    db.close();
  });

  it('POST /productos con body JSON malformado responde 400 con el esquema Error', async () => {
    const db = createDatabase();
    const app = createApp(db);

    const response = await request(app)
      .post('/productos')
      .set('Content-Type', 'application/json')
      .send('{"nombre":');

    expect(response.status).toBe(400);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body).toEqual({ codigo: 400, mensaje: 'JSON inválido' });

    db.close();
  });

  it('un error no controlado responde 500 sin filtrar detalles', async () => {
    const db = createDatabase();
    const app = createApp(db);
    db.close();

    const token = signToken({ id: 1, rol: 'comprador' });
    const response = await request(app)
      .get('/cooperativas')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(500);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body).toEqual({ codigo: 500, mensaje: 'Error interno' });
  });
});
