import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createApp } from './app.js';
import { signToken } from './auth.js';
import { createDatabase, type Db } from './db.js';

process.env.JWT_SECRET = 'test-secret';

interface PedidoItemResponse {
  productoId: number;
  cantidad: number;
  precioUnitario: number;
}

interface PedidoResponse {
  id: number;
  cooperativaId: number;
  estado: string;
  creadoEn: string;
  preparadoEn: string | null;
  entregadoEn: string | null;
  items: PedidoItemResponse[];
  total: number;
}

let db: Db;
let app: ReturnType<typeof createApp>;
let coopA: number;
let coopB: number;
let productA: number;
let productB: number;
let tokenCoopA: string;
let tokenCoopB: string;
let tokenComprador1: string;
let tokenComprador2: string;

function insertarProducto(
  cooperativaId: number,
  nombre: string,
  precio: number,
  stock: number
): number {
  const resultado = db
    .prepare('INSERT INTO productos (cooperativa_id, nombre, precio, stock) VALUES (?, ?, ?, ?)')
    .run(cooperativaId, nombre, precio, stock);
  return Number(resultado.lastInsertRowid);
}

async function crearPedidoComo(
  token: string,
  cooperativaId: number,
  productoId: number,
  cantidad = 1
): Promise<PedidoResponse> {
  const response = await request(app)
    .post('/pedidos')
    .set('Authorization', `Bearer ${token}`)
    .send({ cooperativaId, items: [{ productoId, cantidad }] });
  expect(response.status).toBe(201);
  return response.body as PedidoResponse;
}

function cambiarEstado(token: string, pedidoId: number, body: Record<string, unknown>) {
  return request(app)
    .patch(`/pedidos/${pedidoId}/estado`)
    .set('Authorization', `Bearer ${token}`)
    .send(body);
}

function listarPedidos(token: string, query = '') {
  return request(app).get(`/pedidos${query}`).set('Authorization', `Bearer ${token}`);
}

function estadoEnBase(pedidoId: number): string {
  const fila = db
    .prepare('SELECT estado FROM pedidos WHERE id = ?')
    .get(pedidoId) as unknown as { estado: string };
  return fila.estado;
}

beforeEach(() => {
  db = createDatabase();
  const coopARow = db.prepare('INSERT INTO cooperativas (nombre) VALUES (?)').run('Coop A');
  const coopBRow = db.prepare('INSERT INTO cooperativas (nombre) VALUES (?)').run('Coop B');
  coopA = Number(coopARow.lastInsertRowid);
  coopB = Number(coopBRow.lastInsertRowid);

  const insertarUsuario = db.prepare(
    'INSERT INTO usuarios (usuario, password_hash, rol, cooperativa_id) VALUES (?, ?, ?, ?)'
  );
  const userCoopA = Number(
    insertarUsuario.run('coop-a', 'x', 'cooperativa', coopA).lastInsertRowid
  );
  const userCoopB = Number(
    insertarUsuario.run('coop-b', 'x', 'cooperativa', coopB).lastInsertRowid
  );
  const userComprador1 = Number(
    insertarUsuario.run('comprador-1', 'x', 'comprador', null).lastInsertRowid
  );
  const userComprador2 = Number(
    insertarUsuario.run('comprador-2', 'x', 'comprador', null).lastInsertRowid
  );

  productA = insertarProducto(coopA, 'Producto A', 10, 100);
  productB = insertarProducto(coopB, 'Producto B', 20, 100);

  app = createApp(db);
  tokenCoopA = signToken({ id: userCoopA, rol: 'cooperativa' });
  tokenCoopB = signToken({ id: userCoopB, rol: 'cooperativa' });
  tokenComprador1 = signToken({ id: userComprador1, rol: 'comprador' });
  tokenComprador2 = signToken({ id: userComprador2, rol: 'comprador' });
});

afterEach(() => {
  db.close();
});

describe('HU4 - PATCH /pedidos/{id}/estado', () => {
  it('avanza recibido → preparado → entregado y registra las fechas', async () => {
    const pedido = await crearPedidoComo(tokenComprador1, coopA, productA);
    expect(pedido.estado).toBe('recibido');
    expect(pedido.preparadoEn).toBeNull();
    expect(pedido.entregadoEn).toBeNull();

    const aPreparado = await cambiarEstado(tokenCoopA, pedido.id, { estado: 'preparado' });
    expect(aPreparado.status).toBe(200);
    const preparado = aPreparado.body as PedidoResponse;
    expect(preparado.estado).toBe('preparado');
    expect(typeof preparado.preparadoEn).toBe('string');
    expect(preparado.entregadoEn).toBeNull();

    const aEntregado = await cambiarEstado(tokenCoopA, pedido.id, { estado: 'entregado' });
    expect(aEntregado.status).toBe(200);
    const entregado = aEntregado.body as PedidoResponse;
    expect(entregado.estado).toBe('entregado');
    expect(typeof entregado.preparadoEn).toBe('string');
    expect(typeof entregado.entregadoEn).toBe('string');
  });

  it('responde 409 al saltar de recibido a entregado y no cambia el estado', async () => {
    const pedido = await crearPedidoComo(tokenComprador1, coopA, productA);

    const response = await cambiarEstado(tokenCoopA, pedido.id, { estado: 'entregado' });

    expect(response.status).toBe(409);
    expect(estadoEnBase(pedido.id)).toBe('recibido');
  });

  it('responde 409 al retroceder de entregado a preparado', async () => {
    const pedido = await crearPedidoComo(tokenComprador1, coopA, productA);
    await cambiarEstado(tokenCoopA, pedido.id, { estado: 'preparado' });
    await cambiarEstado(tokenCoopA, pedido.id, { estado: 'entregado' });

    const response = await cambiarEstado(tokenCoopA, pedido.id, { estado: 'preparado' });

    expect(response.status).toBe(409);
    expect(estadoEnBase(pedido.id)).toBe('entregado');
  });

  it('responde 409 al repetir el estado actual', async () => {
    const pedido = await crearPedidoComo(tokenComprador1, coopA, productA);
    await cambiarEstado(tokenCoopA, pedido.id, { estado: 'preparado' });

    const response = await cambiarEstado(tokenCoopA, pedido.id, { estado: 'preparado' });

    expect(response.status).toBe(409);
  });

  it('responde 400 con un estado inexistente', async () => {
    const pedido = await crearPedidoComo(tokenComprador1, coopA, productA);

    const inexistente = await cambiarEstado(tokenCoopA, pedido.id, { estado: 'enviado' });
    const noAvanzable = await cambiarEstado(tokenCoopA, pedido.id, { estado: 'recibido' });

    expect(inexistente.status).toBe(400);
    expect(noAvanzable.status).toBe(400);
  });

  it('responde 400 cuando falta el estado', async () => {
    const pedido = await crearPedidoComo(tokenComprador1, coopA, productA);

    const response = await cambiarEstado(tokenCoopA, pedido.id, {});

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ codigo: 400, mensaje: 'Estado inválido' });
  });

  it('responde 400 con un id no numérico', async () => {
    const response = await request(app)
      .patch('/pedidos/abc/estado')
      .set('Authorization', `Bearer ${tokenCoopA}`)
      .send({ estado: 'preparado' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ codigo: 400, mensaje: 'Identificador inválido' });
  });

  it('responde 404 con un pedido de otra cooperativa y lo deja intacto', async () => {
    const pedido = await crearPedidoComo(tokenComprador1, coopA, productA);

    const response = await cambiarEstado(tokenCoopB, pedido.id, { estado: 'preparado' });

    expect(response.status).toBe(404);
    expect(estadoEnBase(pedido.id)).toBe('recibido');
  });

  it('responde 404 con un pedido inexistente', async () => {
    const response = await cambiarEstado(tokenCoopA, 999999, { estado: 'preparado' });

    expect(response.status).toBe(404);
  });

  it('responde 403 si lo intenta un comprador', async () => {
    const pedido = await crearPedidoComo(tokenComprador1, coopA, productA);

    const response = await cambiarEstado(tokenComprador1, pedido.id, { estado: 'preparado' });

    expect(response.status).toBe(403);
  });

  it('responde 401 sin token', async () => {
    const pedido = await crearPedidoComo(tokenComprador1, coopA, productA);

    const response = await request(app)
      .patch(`/pedidos/${pedido.id}/estado`)
      .send({ estado: 'preparado' });

    expect(response.status).toBe(401);
  });

  it('dos cambios a preparado simultáneos avanzan una sola vez', async () => {
    const pedido = await crearPedidoComo(tokenComprador1, coopA, productA);

    const [primero, segundo] = await Promise.all([
      cambiarEstado(tokenCoopA, pedido.id, { estado: 'preparado' }),
      cambiarEstado(tokenCoopA, pedido.id, { estado: 'preparado' }),
    ]);

    expect([primero.status, segundo.status].sort((a, b) => a - b)).toEqual([200, 409]);
    expect(estadoEnBase(pedido.id)).toBe('preparado');
  });
});

describe('HU4 - GET /pedidos', () => {
  it('la cooperativa ve solo los pedidos de su cooperativa', async () => {
    const deA1 = await crearPedidoComo(tokenComprador1, coopA, productA);
    const deA2 = await crearPedidoComo(tokenComprador2, coopA, productA);
    const deB = await crearPedidoComo(tokenComprador1, coopB, productB);

    const coopAResp = await listarPedidos(tokenCoopA);
    expect(coopAResp.status).toBe(200);
    const idsA = (coopAResp.body as PedidoResponse[]).map((pedido) => pedido.id);
    expect(idsA).toContain(deA1.id);
    expect(idsA).toContain(deA2.id);
    expect(idsA).not.toContain(deB.id);

    const coopBResp = await listarPedidos(tokenCoopB);
    const idsB = (coopBResp.body as PedidoResponse[]).map((pedido) => pedido.id);
    expect(idsB).toContain(deB.id);
    expect(idsB).not.toContain(deA1.id);
    expect(idsB).not.toContain(deA2.id);
  });

  it('el comprador ve solo sus propios pedidos', async () => {
    const mio = await crearPedidoComo(tokenComprador1, coopA, productA);
    const ajeno = await crearPedidoComo(tokenComprador2, coopA, productA);

    const response = await listarPedidos(tokenComprador1);

    expect(response.status).toBe(200);
    const ids = (response.body as PedidoResponse[]).map((pedido) => pedido.id);
    expect(ids).toContain(mio.id);
    expect(ids).not.toContain(ajeno.id);
  });

  it('ordena del más nuevo al más viejo e incluye ítems y total', async () => {
    const primero = await crearPedidoComo(tokenComprador1, coopA, productA, 1);
    const segundo = await crearPedidoComo(tokenComprador1, coopA, productA, 2);

    const response = await listarPedidos(tokenComprador1);
    const pedidos = response.body as PedidoResponse[];
    const ids = pedidos.map((pedido) => pedido.id);

    expect(ids.indexOf(segundo.id)).toBeLessThan(ids.indexOf(primero.id));
    const ultimo = pedidos.find((pedido) => pedido.id === segundo.id);
    expect(ultimo?.items).toEqual([{ productoId: productA, cantidad: 2, precioUnitario: 10 }]);
    expect(ultimo?.total).toBe(20);
  });

  it('filtra por estado', async () => {
    const recibido = await crearPedidoComo(tokenComprador1, coopA, productA);
    const preparado = await crearPedidoComo(tokenComprador1, coopA, productA);
    await cambiarEstado(tokenCoopA, preparado.id, { estado: 'preparado' });

    const response = await listarPedidos(tokenComprador1, '?estado=preparado');

    expect(response.status).toBe(200);
    const ids = (response.body as PedidoResponse[]).map((pedido) => pedido.id);
    expect(ids).toContain(preparado.id);
    expect(ids).not.toContain(recibido.id);
  });

  it('responde 400 con un estado de filtro inválido', async () => {
    const response = await listarPedidos(tokenComprador1, '?estado=enviado');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ codigo: 400, mensaje: 'Estado inválido' });
  });

  it('responde 401 sin token', async () => {
    const response = await request(app).get('/pedidos');

    expect(response.status).toBe(401);
  });
});
