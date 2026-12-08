import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createApp } from './app.js';
import { signToken } from './auth.js';
import { createDatabase, type Db } from './db.js';

process.env.JWT_SECRET = 'test-secret';

interface ProductoResponse {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  cooperativaId: number;
}

interface CooperativaResponse {
  id: number;
  nombre: string;
}

interface TestContext {
  coopA: number;
  coopB: number;
  tokenCoopA: string;
  tokenCoopB: string;
  tokenComprador: string;
}

let db: Db;
let app: ReturnType<typeof createApp>;
let ctx: TestContext;

beforeEach(() => {
  db = createDatabase();

  const coopA = db.prepare('INSERT INTO cooperativas (nombre) VALUES (?)').run('Coop A');
  const coopB = db.prepare('INSERT INTO cooperativas (nombre) VALUES (?)').run('Coop B');
  const coopAId = Number(coopA.lastInsertRowid);
  const coopBId = Number(coopB.lastInsertRowid);

  const insertUser = db.prepare(
    'INSERT INTO usuarios (usuario, password_hash, rol, cooperativa_id) VALUES (?, ?, ?, ?)'
  );
  const userCoopA = Number(insertUser.run('coop-a', 'x', 'cooperativa', coopAId).lastInsertRowid);
  const userCoopB = Number(insertUser.run('coop-b', 'x', 'cooperativa', coopBId).lastInsertRowid);
  const userComprador = Number(
    insertUser.run('comprador', 'x', 'comprador', null).lastInsertRowid
  );

  app = createApp(db);
  ctx = {
    coopA: coopAId,
    coopB: coopBId,
    tokenCoopA: signToken({ id: userCoopA, rol: 'cooperativa' }),
    tokenCoopB: signToken({ id: userCoopB, rol: 'cooperativa' }),
    tokenComprador: signToken({ id: userComprador, rol: 'comprador' }),
  };
});

afterEach(() => {
  db.close();
});

async function postProducto(token: string, body: Record<string, unknown>) {
  return request(app).post('/productos').set('Authorization', `Bearer ${token}`).send(body);
}

async function createProducto(
  token: string,
  body: Record<string, unknown>
): Promise<ProductoResponse> {
  const response = await postProducto(token, body);
  expect(response.status).toBe(201);
  return response.body as ProductoResponse;
}

async function listProductosDe(token: string): Promise<ProductoResponse[]> {
  const response = await request(app).get('/productos').set('Authorization', `Bearer ${token}`);
  expect(response.status).toBe(200);
  return response.body as ProductoResponse[];
}

describe('HU2 - productos de la cooperativa', () => {
  it('POST /productos crea un producto y lo devuelve con su cooperativaId (201)', async () => {
    const response = await postProducto(ctx.tokenCoopA, {
      nombre: 'Mate de calabaza',
      precio: 2500,
      stock: 10,
    });

    expect(response.status).toBe(201);
    const created = response.body as ProductoResponse;
    expect(created).toMatchObject({
      nombre: 'Mate de calabaza',
      precio: 2500,
      stock: 10,
      cooperativaId: ctx.coopA,
    });
    expect(typeof created.id).toBe('number');
  });

  it('GET /productos lista solo los productos de la cooperativa del token', async () => {
    const deA = await createProducto(ctx.tokenCoopA, { nombre: 'A', precio: 1, stock: 1 });
    const deB = await createProducto(ctx.tokenCoopB, { nombre: 'B', precio: 2, stock: 2 });

    const productos = await listProductosDe(ctx.tokenCoopA);
    const ids = productos.map((producto) => producto.id);

    expect(ids).toContain(deA.id);
    expect(ids).not.toContain(deB.id);
  });

  it('PUT /productos/{id} actualiza un producto propio', async () => {
    const created = await createProducto(ctx.tokenCoopA, {
      nombre: 'Viejo',
      precio: 10,
      stock: 2,
    });

    const response = await request(app)
      .put(`/productos/${created.id}`)
      .set('Authorization', `Bearer ${ctx.tokenCoopA}`)
      .send({ nombre: 'Nuevo', precio: 20, stock: 3 });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: created.id,
      nombre: 'Nuevo',
      precio: 20,
      stock: 3,
      cooperativaId: ctx.coopA,
    });
  });

  it('PUT /productos/{id} de otra cooperativa responde 404 y no lo modifica', async () => {
    const created = await createProducto(ctx.tokenCoopB, {
      nombre: 'De B',
      precio: 10,
      stock: 2,
    });

    const response = await request(app)
      .put(`/productos/${created.id}`)
      .set('Authorization', `Bearer ${ctx.tokenCoopA}`)
      .send({ nombre: 'Hackeado', precio: 1, stock: 1 });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ codigo: 404, mensaje: 'Producto no encontrado' });

    const productosB = await listProductosDe(ctx.tokenCoopB);
    expect(productosB.find((producto) => producto.id === created.id)?.nombre).toBe('De B');
  });

  it('PUT /productos/{id} inexistente responde 404', async () => {
    const response = await request(app)
      .put('/productos/999999')
      .set('Authorization', `Bearer ${ctx.tokenCoopA}`)
      .send({ nombre: 'Fantasma', precio: 1, stock: 1 });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ codigo: 404, mensaje: 'Producto no encontrado' });
  });

  it('DELETE /productos/{id} elimina un producto propio (204)', async () => {
    const created = await createProducto(ctx.tokenCoopA, {
      nombre: 'Borrar',
      precio: 1,
      stock: 1,
    });

    const response = await request(app)
      .delete(`/productos/${created.id}`)
      .set('Authorization', `Bearer ${ctx.tokenCoopA}`);

    expect(response.status).toBe(204);

    const productos = await listProductosDe(ctx.tokenCoopA);
    expect(productos.map((producto) => producto.id)).not.toContain(created.id);
  });

  it('DELETE /productos/{id} de otra cooperativa responde 404 y no lo elimina', async () => {
    const created = await createProducto(ctx.tokenCoopB, {
      nombre: 'De B',
      precio: 1,
      stock: 1,
    });

    const response = await request(app)
      .delete(`/productos/${created.id}`)
      .set('Authorization', `Bearer ${ctx.tokenCoopA}`);

    expect(response.status).toBe(404);

    const productosB = await listProductosDe(ctx.tokenCoopB);
    expect(productosB.map((producto) => producto.id)).toContain(created.id);
  });

  it('DELETE /productos/{id} inexistente responde 404', async () => {
    const response = await request(app)
      .delete('/productos/999999')
      .set('Authorization', `Bearer ${ctx.tokenCoopA}`);

    expect(response.status).toBe(404);
  });

  it('DELETE /productos/{id} con pedidos asociados responde 409 y no lo elimina', async () => {
    const created = await createProducto(ctx.tokenCoopA, {
      nombre: 'Con pedido',
      precio: 10,
      stock: 5,
    });

    const pedido = await request(app)
      .post('/pedidos')
      .set('Authorization', `Bearer ${ctx.tokenComprador}`)
      .send({ cooperativaId: ctx.coopA, items: [{ productoId: created.id, cantidad: 1 }] });
    expect(pedido.status).toBe(201);

    const response = await request(app)
      .delete(`/productos/${created.id}`)
      .set('Authorization', `Bearer ${ctx.tokenCoopA}`);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      codigo: 409,
      mensaje: 'El producto tiene pedidos asociados',
    });

    const productos = await listProductosDe(ctx.tokenCoopA);
    expect(productos.map((producto) => producto.id)).toContain(created.id);
  });

  it('POST /productos con body vacío responde 400', async () => {
    const response = await postProducto(ctx.tokenCoopA, {});

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ codigo: 400, mensaje: 'Datos inválidos' });
  });

  it('POST /productos con nombre vacío responde 400', async () => {
    const response = await postProducto(ctx.tokenCoopA, { nombre: '   ', precio: 10, stock: 1 });

    expect(response.status).toBe(400);
  });

  it('POST /productos con stock negativo responde 400', async () => {
    const response = await postProducto(ctx.tokenCoopA, { nombre: 'X', precio: 10, stock: -1 });

    expect(response.status).toBe(400);
  });

  it('POST /productos con stock no entero responde 400', async () => {
    const response = await postProducto(ctx.tokenCoopA, { nombre: 'X', precio: 10, stock: 1.5 });

    expect(response.status).toBe(400);
  });

  it('POST /productos con precio no numérico responde 400', async () => {
    const response = await postProducto(ctx.tokenCoopA, { nombre: 'X', precio: 'diez', stock: 1 });

    expect(response.status).toBe(400);
  });

  it('POST /productos con precio negativo responde 400', async () => {
    const response = await postProducto(ctx.tokenCoopA, { nombre: 'X', precio: -5, stock: 1 });

    expect(response.status).toBe(400);
  });

  it('POST /productos con campos faltantes responde 400', async () => {
    const response = await postProducto(ctx.tokenCoopA, { nombre: 'X' });

    expect(response.status).toBe(400);
  });

  it('PUT /productos/abc responde 400 por id no numérico', async () => {
    const response = await request(app)
      .put('/productos/abc')
      .set('Authorization', `Bearer ${ctx.tokenCoopA}`)
      .send({ nombre: 'X', precio: 1, stock: 1 });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ codigo: 400, mensaje: 'Identificador inválido' });
  });

  it('DELETE /productos/abc responde 400 por id no numérico', async () => {
    const response = await request(app)
      .delete('/productos/abc')
      .set('Authorization', `Bearer ${ctx.tokenCoopA}`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ codigo: 400, mensaje: 'Identificador inválido' });
  });

  it('GET /productos sin token responde 401', async () => {
    const response = await request(app).get('/productos');

    expect(response.status).toBe(401);
  });

  it('GET /productos con rol comprador responde 403', async () => {
    const response = await request(app)
      .get('/productos')
      .set('Authorization', `Bearer ${ctx.tokenComprador}`);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ codigo: 403, mensaje: 'Rol incorrecto' });
  });

  it('POST /productos con rol comprador responde 403', async () => {
    const response = await request(app)
      .post('/productos')
      .set('Authorization', `Bearer ${ctx.tokenComprador}`)
      .send({ nombre: 'X', precio: 1, stock: 1 });

    expect(response.status).toBe(403);
  });
});

describe('HU2 - lectura del comprador', () => {
  it('GET /cooperativas lista las cooperativas para el comprador', async () => {
    const response = await request(app)
      .get('/cooperativas')
      .set('Authorization', `Bearer ${ctx.tokenComprador}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual<CooperativaResponse[]>([
      { id: ctx.coopA, nombre: 'Coop A' },
      { id: ctx.coopB, nombre: 'Coop B' },
    ]);
  });

  it('GET /cooperativas con rol cooperativa responde 403', async () => {
    const response = await request(app)
      .get('/cooperativas')
      .set('Authorization', `Bearer ${ctx.tokenCoopA}`);

    expect(response.status).toBe(403);
  });

  it('GET /cooperativas sin token responde 401', async () => {
    const response = await request(app).get('/cooperativas');

    expect(response.status).toBe(401);
  });

  it('GET /cooperativas/{id}/productos lista los productos de esa cooperativa', async () => {
    const deA = await createProducto(ctx.tokenCoopA, { nombre: 'A', precio: 1, stock: 1 });
    await createProducto(ctx.tokenCoopB, { nombre: 'B', precio: 2, stock: 2 });

    const response = await request(app)
      .get(`/cooperativas/${ctx.coopA}/productos`)
      .set('Authorization', `Bearer ${ctx.tokenComprador}`);

    expect(response.status).toBe(200);
    const productos = response.body as ProductoResponse[];
    expect(productos.map((producto) => producto.id)).toEqual([deA.id]);
  });

  it('GET /cooperativas/{id}/productos de cooperativa inexistente responde 404', async () => {
    const response = await request(app)
      .get('/cooperativas/999999/productos')
      .set('Authorization', `Bearer ${ctx.tokenComprador}`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ codigo: 404, mensaje: 'Cooperativa no encontrada' });
  });

  it('GET /cooperativas/abc/productos responde 400 por id no numérico', async () => {
    const response = await request(app)
      .get('/cooperativas/abc/productos')
      .set('Authorization', `Bearer ${ctx.tokenComprador}`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ codigo: 400, mensaje: 'Identificador inválido' });
  });

  it('GET /cooperativas/{id}/productos con rol cooperativa responde 403', async () => {
    const response = await request(app)
      .get(`/cooperativas/${ctx.coopA}/productos`)
      .set('Authorization', `Bearer ${ctx.tokenCoopA}`);

    expect(response.status).toBe(403);
  });
});
