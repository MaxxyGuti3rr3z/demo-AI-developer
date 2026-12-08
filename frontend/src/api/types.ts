export type Rol = 'cooperativa' | 'comprador';

export interface LoginRequest {
  usuario: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  rol: Rol;
}

export interface Producto {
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

export interface PedidoItemInput {
  productoId: number;
  cantidad: number;
}

export interface PedidoInput {
  cooperativaId: number;
  items: PedidoItemInput[];
}

export interface PedidoItem {
  productoId: number;
  cantidad: number;
  precioUnitario: number;
}

export type PedidoEstado = 'recibido' | 'preparado' | 'entregado';

export interface Pedido {
  id: number;
  cooperativaId: number;
  estado: PedidoEstado;
  creadoEn: string;
  preparadoEn: string | null;
  entregadoEn: string | null;
  items: PedidoItem[];
  total: number;
}

export type PedidoEstadoInput = 'preparado' | 'entregado';

export interface VentaPorProducto {
  productoId: number;
  nombre: string;
  cantidad: number;
  monto: number;
}

export interface VentaPorMes {
  mes: string;
  cantidad: number;
  monto: number;
}

export interface Ventas {
  porProducto: VentaPorProducto[];
  porMes: VentaPorMes[];
}

export interface ApiErrorInfo {
  codigo: number;
  mensaje: string;
}
