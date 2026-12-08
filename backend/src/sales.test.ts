import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createApp } from './app.js';
import { signToken } from './auth.js';
import { createDatabase, type Db } from './db.js';

process.env.JWT_SECRET = 'test-secret';

interface VentaProducto {
  productoId: number;
  nombre: string;
  cantidad: number;
  monto: number;
}

interface VentaMes {
  mes: string;
  cantidad: number;
  monto: number;
}

interface Ventas {
  porProducto: VentaProducto[];
  porMes: VentaMes[];
}

interface PedidoCreado {
  id: number;
}

let db: Db;
let app: ReturnType<typeof createApp>;
let coopA: number;
let coopB: number;
let a1: number;
let a2: number;
let b1: number;
let tokenCoopA: string;
let tokenCoopB: string;
let tokenComprador: string;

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

async function crearPedido(
  cooperativaId: number,
  items: Array<{ productoId: number; cantidad: number }>
): Promise<PedidoCreado> {
  const response = await request(app)
    .post('/pedidos')
    .set('Authorization', `Bearer ${tokenComprador}`)
    .send({ cooperativaId, items });
  expect(response.status).toBe(201);
  return response.body as PedidoCreado;
}

function fijarMes(pedidoId: number, creadoEn: string): void {
  db.prepare('UPDATE pedidos SET creado_en = ? WHERE id = ?').run(creadoEn, pedidoId);
}

function pedirVentas(token: string) {
  return request(app).get('/ventas').set('Authorization', `Bearer ${token}`);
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
  const userComprador = Number(
    insertarUsuario.run('comprador', 'x', 'comprador', null).lastInsertRowid
  );

  a1 = insertarProducto(coopA, 'A1', 10, 100);
  a2 = insertarProducto(coopA, 'A2', 5, 100);
  b1 = insertarProducto(coopB, 'B1', 100, 100);

  app = createApp(db);
  tokenCoopA = signToken({ id: userCoopA, rol: 'cooperativa' });
  tokenCoopB = signToken({ id: userCoopB, rol: 'cooperativa' });
  tokenComprador = signToken({ id: userComprador, rol: 'comprador' });
});

afterEach(() => {
  db.close();
});

describe('GET /ventas', () => {
  it('agrega totales por producto y por mes con pedidos en distintos meses', async () => {
    const enero = await crearPedido(coopA, [
      { productoId: a1, cantidad: 2 },
      { productoId: a2, cantidad: 1 },
    ]);
    fijarMes(enero.id, '2026-01-15T10:00:00.000Z');

    const febrero = await crearPedido(coopA, [{ productoId: a1, cantidad: 1 }]);
    fijarMes(febrero.id, '2026-02-10T10:00:00.000Z');

    const response = await pedirVentas(tokenCoopA);

    expect(response.status).toBe(200);
    const ventas = response.body as Ventas;
    expect(ventas.porProducto).toEqual([
      { productoId: a1, nombre: 'A1', cantidad: 3, monto: 30 },
      { productoId: a2, nombre: 'A2', cantidad: 1, monto: 5 },
    ]);
    expect(ventas.porMes).toEqual([
      { mes: '2026-01', cantidad: 3, monto: 25 },
      { mes: '2026-02', cantidad: 1, monto: 10 },
    ]);
  });

  it('usa el precio congelado aunque el producto cambie de precio después', async () => {
    await crearPedido(coopA, [{ productoId: a1, cantidad: 2 }]);
    db.prepare('UPDATE productos SET precio = ? WHERE id = ?').run(999, a1);

    const response = await pedirVentas(tokenCoopA);

    expect(response.status).toBe(200);
    const ventas = response.body as Ventas;
    expect(ventas.porProducto).toEqual([
      { productoId: a1, nombre: 'A1', cantidad: 2, monto: 20 },
    ]);
  });

  it('no mezcla ventas de otra cooperativa', async () => {
    await crearPedido(coopA, [{ productoId: a1, cantidad: 2 }]);
    await crearPedido(coopB, [{ productoId: b1, cantidad: 1 }]);

    const soloA = (await pedirVentas(tokenCoopA)).body as Ventas;
    expect(soloA.porProducto).toEqual([
      { productoId: a1, nombre: 'A1', cantidad: 2, monto: 20 },
    ]);
    expect(soloA.porProducto.some((venta) => venta.productoId === b1)).toBe(false);

    const soloB = (await pedirVentas(tokenCoopB)).body as Ventas;
    expect(soloB.porProducto).toEqual([
      { productoId: b1, nombre: 'B1', cantidad: 1, monto: 100 },
    ]);
    expect(soloB.porProducto.some((venta) => venta.productoId === a1)).toBe(false);
  });

  it('devuelve las dos listas vacías cuando no hay ventas', async () => {
    const response = await pedirVentas(tokenCoopA);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ porProducto: [], porMes: [] });
  });

  it('redondea el monto a 2 decimales', async () => {
    const decimal = insertarProducto(coopA, 'Decimal', 0.1, 100);
    await crearPedido(coopA, [{ productoId: decimal, cantidad: 3 }]);

    const response = await pedirVentas(tokenCoopA);

    expect(response.status).toBe(200);
    expect((response.body as Ventas).porProducto).toEqual([
      { productoId: decimal, nombre: 'Decimal', cantidad: 3, monto: 0.3 },
    ]);
  });

  it('responde 403 si lo intenta un comprador', async () => {
    const response = await pedirVentas(tokenComprador);

    expect(response.status).toBe(403);
  });

  it('responde 401 sin token', async () => {
    const response = await request(app).get('/ventas');

    expect(response.status).toBe(401);
  });
});
