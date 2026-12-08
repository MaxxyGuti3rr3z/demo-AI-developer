import type { Db } from './db.js';

export interface ProductoRow {
  id: number;
  cooperativa_id: number;
  nombre: string;
  precio: number;
  stock: number;
}

export interface ProductoDto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  cooperativaId: number;
}

export interface ProductoInput {
  nombre: string;
  precio: number;
  stock: number;
}

export interface CooperativaResumen {
  id: number;
  nombre: string;
}

function toDto(row: ProductoRow): ProductoDto {
  return {
    id: row.id,
    nombre: row.nombre,
    precio: row.precio,
    stock: row.stock,
    cooperativaId: row.cooperativa_id,
  };
}

export function isProductoInput(body: unknown): body is ProductoInput {
  if (typeof body !== 'object' || body === null) {
    return false;
  }
  const { nombre, precio, stock } = body as Record<string, unknown>;
  if (typeof nombre !== 'string' || nombre.trim().length === 0) {
    return false;
  }
  if (typeof precio !== 'number' || !Number.isFinite(precio) || precio < 0) {
    return false;
  }
  if (typeof stock !== 'number' || !Number.isInteger(stock) || stock < 0) {
    return false;
  }
  return true;
}

export function getCooperativaIdDeUsuario(db: Db, usuarioId: number): number | undefined {
  const row = db
    .prepare('SELECT cooperativa_id FROM usuarios WHERE id = ?')
    .get(usuarioId) as { cooperativa_id: number | null } | undefined;
  if (row === undefined || row.cooperativa_id === null) {
    return undefined;
  }
  return row.cooperativa_id;
}

export function listProductos(db: Db, cooperativaId: number): ProductoDto[] {
  const rows = db
    .prepare(
      'SELECT id, cooperativa_id, nombre, precio, stock FROM productos WHERE cooperativa_id = ? ORDER BY id'
    )
    .all(cooperativaId) as unknown as ProductoRow[];
  return rows.map(toDto);
}

export function createProducto(db: Db, cooperativaId: number, input: ProductoInput): ProductoDto {
  const result = db
    .prepare('INSERT INTO productos (cooperativa_id, nombre, precio, stock) VALUES (?, ?, ?, ?)')
    .run(cooperativaId, input.nombre, input.precio, input.stock);
  const row = db
    .prepare('SELECT id, cooperativa_id, nombre, precio, stock FROM productos WHERE id = ?')
    .get(Number(result.lastInsertRowid)) as unknown as ProductoRow;
  return toDto(row);
}

export function updateProducto(
  db: Db,
  cooperativaId: number,
  id: number,
  input: ProductoInput
): ProductoDto | undefined {
  const existing = db
    .prepare('SELECT id FROM productos WHERE id = ? AND cooperativa_id = ?')
    .get(id, cooperativaId);
  if (existing === undefined) {
    return undefined;
  }

  db.prepare(
    'UPDATE productos SET nombre = ?, precio = ?, stock = ? WHERE id = ? AND cooperativa_id = ?'
  ).run(input.nombre, input.precio, input.stock, id, cooperativaId);

  const row = db
    .prepare('SELECT id, cooperativa_id, nombre, precio, stock FROM productos WHERE id = ?')
    .get(id) as unknown as ProductoRow;
  return toDto(row);
}

export type DeleteProductoResult =
  | { tipo: 'eliminado' }
  | { tipo: 'no_encontrado' }
  | { tipo: 'tiene_pedidos' };

export function deleteProducto(db: Db, cooperativaId: number, id: number): DeleteProductoResult {
  const existe = db
    .prepare('SELECT 1 AS existe FROM productos WHERE id = ? AND cooperativa_id = ?')
    .get(id, cooperativaId);
  if (existe === undefined) {
    return { tipo: 'no_encontrado' };
  }

  const conPedidos = db
    .prepare('SELECT 1 AS existe FROM pedido_items WHERE producto_id = ? LIMIT 1')
    .get(id);
  if (conPedidos !== undefined) {
    return { tipo: 'tiene_pedidos' };
  }

  db.prepare('DELETE FROM productos WHERE id = ? AND cooperativa_id = ?').run(id, cooperativaId);
  return { tipo: 'eliminado' };
}

export function listCooperativas(db: Db): CooperativaResumen[] {
  return db
    .prepare('SELECT id, nombre FROM cooperativas ORDER BY id')
    .all() as unknown as CooperativaResumen[];
}

export function cooperativaExiste(db: Db, cooperativaId: number): boolean {
  return (
    db.prepare('SELECT 1 AS existe FROM cooperativas WHERE id = ?').get(cooperativaId) !== undefined
  );
}
