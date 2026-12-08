import type { Db } from './db.js';

export interface VentaProductoDto {
  productoId: number;
  nombre: string;
  cantidad: number;
  monto: number;
}

export interface VentaMesDto {
  mes: string;
  cantidad: number;
  monto: number;
}

export interface VentasDto {
  porProducto: VentaProductoDto[];
  porMes: VentaMesDto[];
}

interface VentaProductoRow {
  producto_id: number;
  nombre: string;
  cantidad: number;
  monto: number;
}

interface VentaMesRow {
  mes: string;
  cantidad: number;
  monto: number;
}

export function getVentas(db: Db, cooperativaId: number): VentasDto {
  const porProductoRows = db
    .prepare(
      `SELECT p.id AS producto_id,
              p.nombre AS nombre,
              SUM(pi.cantidad) AS cantidad,
              ROUND(SUM(pi.cantidad * pi.precio_unitario), 2) AS monto
       FROM pedidos ped
       JOIN pedido_items pi ON pi.pedido_id = ped.id
       JOIN productos p ON p.id = pi.producto_id
       WHERE ped.cooperativa_id = ? AND p.cooperativa_id = ?
       GROUP BY p.id, p.nombre
       ORDER BY p.id ASC`
    )
    .all(cooperativaId, cooperativaId) as unknown as VentaProductoRow[];

  const porMesRows = db
    .prepare(
      `SELECT strftime('%Y-%m', ped.creado_en) AS mes,
              SUM(pi.cantidad) AS cantidad,
              ROUND(SUM(pi.cantidad * pi.precio_unitario), 2) AS monto
       FROM pedidos ped
       JOIN pedido_items pi ON pi.pedido_id = ped.id
       JOIN productos p ON p.id = pi.producto_id
       WHERE ped.cooperativa_id = ? AND p.cooperativa_id = ?
       GROUP BY mes
       ORDER BY mes ASC`
    )
    .all(cooperativaId, cooperativaId) as unknown as VentaMesRow[];

  return {
    porProducto: porProductoRows.map((row) => ({
      productoId: row.producto_id,
      nombre: row.nombre,
      cantidad: row.cantidad,
      monto: row.monto,
    })),
    porMes: porMesRows.map((row) => ({
      mes: row.mes,
      cantidad: row.cantidad,
      monto: row.monto,
    })),
  };
}
