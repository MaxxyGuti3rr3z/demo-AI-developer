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
  items: PedidoItemResponse[];
  total: number;
}

let db: Db;
let app: ReturnType<typeof createApp>;
let coopA: number;
let coopB: number;
let tokenComprador: string;
let tokenCoopA: string;
let p1: number;
let p2: number;
let p3: number;
let pUltimo: number;

function insertarProducto(
  cooperativaId: number,
  nombre: string,
  precio: number,
  stock: number
): number {
  const resultado = db
    .prepare(
      'INSERT INTO productos (cooperativa_id, nombre, precio, stock) VALUES (?, ?, ?, ?)'
    )
    .run(cooperativaId, nombre, precio, stock);
  return Number(resultado.lastInsertRowid);
}

function stockDe(productoId: number): number {
  const fila = db
    .prepare('SELECT stock FROM productos WHERE id = ?')
    .get(productoId) as unknown as { stock: number };
  return fila.stock;
}

function contarPedidos(): number {
  const fila = db.prepare('SELECT COUNT(*) AS total FROM pedidos').get() as unknown as {
    total: number;
  };
  return fila.total;
}

function crearPedido(token: string, body: Record<string, unknown>) {
  return request(app).post('/pedidos').set('Authorization', `Bearer ${token}`).send(body);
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
  const compradorId = Number(
    insertarUsuario.run('comprador', 'x', 'comprador', null).lastInsertRowid
  );
  const coopAUsuarioId = Number(
    insertarUsuario.run('coop-a', 'x', 'cooperativa', coopA).lastInsertRowid
  );

  p1 = insertarProducto(coopA, 'P1', 10, 10);
  p2 = insertarProducto(coopA, 'P2', 20, 5);
  p3 = insertarProducto(coopB, 'P3', 30, 10);
  pUltimo = insertarProducto(coopA, 'Ultimo', 5, 1);

  app = createApp(db);
  tokenComprador = signToken({ id: compradorId, rol: 'comprador' });
  tokenCoopA = signToken({ id: coopAUsuarioId, rol: 'cooperativa' });
});

afterEach(() => {
  db.close();
});

describe('POST /pedidos', () => {
  it('crea un pedido válido con estado recibido y descuenta el stock', async () => {
    const response = await crearPedido(tokenComprador, {
      cooperativaId: coopA,
      items: [
        { productoId: p1, cantidad: 2 },
        { productoId: p2, cantidad: 1 },
      ],
    });

    expect(response.status).toBe(201);
    const pedido = response.body as PedidoResponse;
    expect(pedido.cooperativaId).toBe(coopA);
    expect(pedido.estado).toBe('recibido');
    expect(typeof pedido.id).toBe('number');
    expect(typeof pedido.creadoEn).toBe('string');
    expect(pedido.items).toEqual([
      { productoId: p1, cantidad: 2, precioUnitario: 10 },
      { productoId: p2, cantidad: 1, precioUnitario: 20 },
    ]);
    expect(pedido.total).toBe(40);
    expect(stockDe(p1)).toBe(8);
    expect(stockDe(p2)).toBe(4);
  });

  it('guarda el precio unitario vigente al momento del pedido', async () => {
    const response = await crearPedido(tokenComprador, {
      cooperativaId: coopA,
      items: [{ productoId: p1, cantidad: 1 }],
    });
    const pedido = response.body as PedidoResponse;

    db.prepare('UPDATE productos SET precio = ? WHERE id = ?').run(999, p1);
    const fila = db
      .prepare('SELECT precio_unitario FROM pedido_items WHERE pedido_id = ?')
      .get(pedido.id) as unknown as { precio_unitario: number };

    expect(pedido.total).toBe(10);
    expect(fila.precio_unitario).toBe(10);
  });

  it('redondea el total a 2 decimales', async () => {
    const productoDecimal = insertarProducto(coopA, 'Decimal', 0.1, 10);

    const response = await crearPedido(tokenComprador, {
      cooperativaId: coopA,
      items: [{ productoId: productoDecimal, cantidad: 3 }],
    });

    expect(response.status).toBe(201);
    expect((response.body as PedidoResponse).total).toBe(0.3);
  });

  it('responde 409 y hace rollback si falla el segundo ítem del pedido', async () => {
    const stockP1 = stockDe(p1);
    const stockP2 = stockDe(p2);

    const response = await crearPedido(tokenComprador, {
      cooperativaId: coopA,
      items: [
        { productoId: p1, cantidad: 1 },
        { productoId: p2, cantidad: 999 },
      ],
    });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ codigo: 409, mensaje: 'Stock insuficiente' });
    expect(stockDe(p1)).toBe(stockP1);
    expect(stockDe(p2)).toBe(stockP2);
    expect(contarPedidos()).toBe(0);
  });

  it('responde 400 si el pedido no tiene ítems', async () => {
    const response = await crearPedido(tokenComprador, { cooperativaId: coopA, items: [] });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ codigo: 400, mensaje: 'Datos inválidos' });
  });

  it('responde 400 con cantidad cero', async () => {
    const response = await crearPedido(tokenComprador, {
      cooperativaId: coopA,
      items: [{ productoId: p1, cantidad: 0 }],
    });

    expect(response.status).toBe(400);
  });

  it('responde 400 con cantidad negativa', async () => {
    const response = await crearPedido(tokenComprador, {
      cooperativaId: coopA,
      items: [{ productoId: p1, cantidad: -1 }],
    });

    expect(response.status).toBe(400);
  });

  it('responde 400 con cantidad no entera', async () => {
    const response = await crearPedido(tokenComprador, {
      cooperativaId: coopA,
      items: [{ productoId: p1, cantidad: 1.5 }],
    });

    expect(response.status).toBe(400);
  });

  it('responde 400 si hay productos repetidos', async () => {
    const response = await crearPedido(tokenComprador, {
      cooperativaId: coopA,
      items: [
        { productoId: p1, cantidad: 1 },
        { productoId: p1, cantidad: 2 },
      ],
    });

    expect(response.status).toBe(400);
  });

  it('responde 404 si un producto es de otra cooperativa', async () => {
    const response = await crearPedido(tokenComprador, {
      cooperativaId: coopA,
      items: [{ productoId: p3, cantidad: 1 }],
    });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      codigo: 404,
      mensaje: 'Cooperativa o producto no encontrado',
    });
    expect(contarPedidos()).toBe(0);
  });

  it('responde 404 si un producto no existe', async () => {
    const response = await crearPedido(tokenComprador, {
      cooperativaId: coopA,
      items: [{ productoId: 999999, cantidad: 1 }],
    });

    expect(response.status).toBe(404);
  });

  it('responde 404 si la cooperativa no existe', async () => {
    const response = await crearPedido(tokenComprador, {
      cooperativaId: 999999,
      items: [{ productoId: p1, cantidad: 1 }],
    });

    expect(response.status).toBe(404);
  });

  it('responde 403 si el rol es cooperativa', async () => {
    const response = await crearPedido(tokenCoopA, {
      cooperativaId: coopA,
      items: [{ productoId: p1, cantidad: 1 }],
    });

    expect(response.status).toBe(403);
  });

  it('responde 401 sin token', async () => {
    const response = await request(app)
      .post('/pedidos')
      .send({ cooperativaId: coopA, items: [{ productoId: p1, cantidad: 1 }] });

    expect(response.status).toBe(401);
  });

  it('con dos pedidos simultáneos por la última unidad, uno responde 201 y el otro 409', async () => {
    const body = { cooperativaId: coopA, items: [{ productoId: pUltimo, cantidad: 1 }] };

    const [primero, segundo] = await Promise.all([
      crearPedido(tokenComprador, body),
      crearPedido(tokenComprador, body),
    ]);

    expect([primero.status, segundo.status].sort((a, b) => a - b)).toEqual([201, 409]);
    expect(stockDe(pUltimo)).toBe(0);
    expect(contarPedidos()).toBe(1);
  });
});
