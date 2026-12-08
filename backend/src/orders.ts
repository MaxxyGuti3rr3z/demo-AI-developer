import { runInTransaction, type Db } from './db.js';

export type PedidoEstado = 'recibido' | 'preparado' | 'entregado';

export interface PedidoItemInput {
  productoId: number;
  cantidad: number;
}

export interface PedidoInput {
  cooperativaId: number;
  items: PedidoItemInput[];
}

export interface PedidoItemDto {
  productoId: number;
  cantidad: number;
  precioUnitario: number;
}

export interface PedidoDto {
  id: number;
  cooperativaId: number;
  estado: PedidoEstado;
  creadoEn: string;
  preparadoEn: string | null;
  entregadoEn: string | null;
  items: PedidoItemDto[];
  total: number;
}

export type CreatePedidoResult =
  | { tipo: 'creado'; pedido: PedidoDto }
  | { tipo: 'no_encontrado' }
  | { tipo: 'sin_stock' };

class PedidoNoEncontradoError extends Error {}
class PedidoSinStockError extends Error {}

function esEnteroPositivo(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

export function isPedidoInput(body: unknown): body is PedidoInput {
  if (typeof body !== 'object' || body === null) {
    return false;
  }
  const { cooperativaId, items } = body as Record<string, unknown>;
  if (!esEnteroPositivo(cooperativaId)) {
    return false;
  }
  if (!Array.isArray(items) || items.length === 0) {
    return false;
  }
  const productosVistos = new Set<number>();
  for (const item of items) {
    if (typeof item !== 'object' || item === null) {
      return false;
    }
    const { productoId, cantidad } = item as Record<string, unknown>;
    if (!esEnteroPositivo(productoId) || !esEnteroPositivo(cantidad)) {
      return false;
    }
    if (productosVistos.has(productoId)) {
      return false;
    }
    productosVistos.add(productoId);
  }
  return true;
}

function redondearADosDecimales(value: number): number {
  return Math.round(value * 100) / 100;
}

export function createPedido(
  db: Db,
  compradorId: number,
  input: PedidoInput
): CreatePedidoResult {
  try {
    const pedido = runInTransaction(db, (): PedidoDto => {
      const cooperativa = db
        .prepare('SELECT id FROM cooperativas WHERE id = ?')
        .get(input.cooperativaId);
      if (cooperativa === undefined) {
        throw new PedidoNoEncontradoError();
      }

      const items: PedidoItemDto[] = input.items.map((item) => {
        const producto = db
          .prepare('SELECT precio FROM productos WHERE id = ? AND cooperativa_id = ?')
          .get(item.productoId, input.cooperativaId) as unknown as
          | { precio: number }
          | undefined;
        if (producto === undefined) {
          throw new PedidoNoEncontradoError();
        }
        return {
          productoId: item.productoId,
          cantidad: item.cantidad,
          precioUnitario: producto.precio,
        };
      });

      const creadoEn = new Date().toISOString();
      const creado = db
        .prepare(
          'INSERT INTO pedidos (comprador_id, cooperativa_id, estado, creado_en) VALUES (?, ?, ?, ?)'
        )
        .run(compradorId, input.cooperativaId, 'recibido', creadoEn);
      const pedidoId = Number(creado.lastInsertRowid);

      for (const item of items) {
        const actualizado = db
          .prepare(
            'UPDATE productos SET stock = stock - ? WHERE id = ? AND stock >= ? AND cooperativa_id = ?'
          )
          .run(item.cantidad, item.productoId, item.cantidad, input.cooperativaId);
        if (Number(actualizado.changes) === 0) {
          throw new PedidoSinStockError();
        }
        db.prepare(
          'INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario) VALUES (?, ?, ?, ?)'
        ).run(pedidoId, item.productoId, item.cantidad, item.precioUnitario);
      }

      const total = redondearADosDecimales(
        items.reduce((acumulado, item) => acumulado + item.cantidad * item.precioUnitario, 0)
      );

      return {
        id: pedidoId,
        cooperativaId: input.cooperativaId,
        estado: 'recibido',
        creadoEn,
        preparadoEn: null,
        entregadoEn: null,
        items,
        total,
      };
    });

    return { tipo: 'creado', pedido };
  } catch (error: unknown) {
    if (error instanceof PedidoNoEncontradoError) {
      return { tipo: 'no_encontrado' };
    }
    if (error instanceof PedidoSinStockError) {
      return { tipo: 'sin_stock' };
    }
    throw error;
  }
}

export type PedidoEstadoAvance = 'preparado' | 'entregado';

export interface PedidoFiltro {
  estado: PedidoEstado | null;
}

export function esPedidoEstado(value: unknown): value is PedidoEstado {
  return value === 'recibido' || value === 'preparado' || value === 'entregado';
}

export function isAvanceEstadoInput(body: unknown): body is { estado: PedidoEstadoAvance } {
  if (typeof body !== 'object' || body === null) {
    return false;
  }
  const { estado } = body as Record<string, unknown>;
  return estado === 'preparado' || estado === 'entregado';
}

interface PedidoHeaderRow {
  id: number;
  cooperativa_id: number;
  estado: PedidoEstado;
  creado_en: string;
  preparado_en: string | null;
  entregado_en: string | null;
}

interface PedidoItemRow {
  producto_id: number;
  cantidad: number;
  precio_unitario: number;
}

function cargarItems(db: Db, pedidoId: number): PedidoItemRow[] {
  return db
    .prepare(
      'SELECT producto_id, cantidad, precio_unitario FROM pedido_items WHERE pedido_id = ? ORDER BY producto_id'
    )
    .all(pedidoId) as unknown as PedidoItemRow[];
}

function toPedidoDto(header: PedidoHeaderRow, itemRows: PedidoItemRow[]): PedidoDto {
  const items: PedidoItemDto[] = itemRows.map((row) => ({
    productoId: row.producto_id,
    cantidad: row.cantidad,
    precioUnitario: row.precio_unitario,
  }));
  const total = redondearADosDecimales(
    items.reduce((acumulado, item) => acumulado + item.cantidad * item.precioUnitario, 0)
  );
  return {
    id: header.id,
    cooperativaId: header.cooperativa_id,
    estado: header.estado,
    creadoEn: header.creado_en,
    preparadoEn: header.preparado_en,
    entregadoEn: header.entregado_en,
    items,
    total,
  };
}

export function listPedidosDeCooperativa(
  db: Db,
  cooperativaId: number,
  filtro: PedidoFiltro
): PedidoDto[] {
  const estado = filtro.estado;
  const headers = db
    .prepare(
      'SELECT id, cooperativa_id, estado, creado_en, preparado_en, entregado_en FROM pedidos WHERE cooperativa_id = ? AND (? IS NULL OR estado = ?) ORDER BY id DESC'
    )
    .all(cooperativaId, estado, estado) as unknown as PedidoHeaderRow[];
  return headers.map((header) => toPedidoDto(header, cargarItems(db, header.id)));
}

export function listPedidosDeComprador(
  db: Db,
  compradorId: number,
  filtro: PedidoFiltro
): PedidoDto[] {
  const estado = filtro.estado;
  const headers = db
    .prepare(
      'SELECT id, cooperativa_id, estado, creado_en, preparado_en, entregado_en FROM pedidos WHERE comprador_id = ? AND (? IS NULL OR estado = ?) ORDER BY id DESC'
    )
    .all(compradorId, estado, estado) as unknown as PedidoHeaderRow[];
  return headers.map((header) => toPedidoDto(header, cargarItems(db, header.id)));
}

export type CambiarEstadoResult =
  | { tipo: 'actualizado'; pedido: PedidoDto }
  | { tipo: 'no_encontrado' }
  | { tipo: 'transicion_invalida' };

export function cambiarEstadoPedido(
  db: Db,
  cooperativaId: number,
  pedidoId: number,
  nuevoEstado: PedidoEstadoAvance
): CambiarEstadoResult {
  const ahora = new Date().toISOString();

  let cambios: number;
  if (nuevoEstado === 'preparado') {
    const resultado = db
      .prepare(
        'UPDATE pedidos SET estado = ?, preparado_en = ? WHERE id = ? AND cooperativa_id = ? AND estado = ?'
      )
      .run('preparado', ahora, pedidoId, cooperativaId, 'recibido');
    cambios = Number(resultado.changes);
  } else {
    const resultado = db
      .prepare(
        'UPDATE pedidos SET estado = ?, entregado_en = ? WHERE id = ? AND cooperativa_id = ? AND estado = ?'
      )
      .run('entregado', ahora, pedidoId, cooperativaId, 'preparado');
    cambios = Number(resultado.changes);
  }

  if (cambios === 0) {
    const actual = db
      .prepare('SELECT estado FROM pedidos WHERE id = ? AND cooperativa_id = ?')
      .get(pedidoId, cooperativaId) as { estado: PedidoEstado } | undefined;
    if (actual === undefined) {
      return { tipo: 'no_encontrado' };
    }
    return { tipo: 'transicion_invalida' };
  }

  const header = db
    .prepare(
      'SELECT id, cooperativa_id, estado, creado_en, preparado_en, entregado_en FROM pedidos WHERE id = ?'
    )
    .get(pedidoId) as PedidoHeaderRow | undefined;
  if (header === undefined) {
    return { tipo: 'no_encontrado' };
  }
  return { tipo: 'actualizado', pedido: toPedidoDto(header, cargarItems(db, pedidoId)) };
}
