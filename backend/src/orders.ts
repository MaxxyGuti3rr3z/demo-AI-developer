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
