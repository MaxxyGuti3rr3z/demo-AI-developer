import type { Pedido, PedidoEstado, PedidoEstadoInput } from '../api/types';

export function ordenarPedidos(pedidos: Pedido[]): Pedido[] {
  return [...pedidos].sort((a, b) => Date.parse(b.creadoEn) - Date.parse(a.creadoEn));
}

export function etiquetaEstado(estado: PedidoEstado): string {
  if (estado === 'recibido') {
    return 'Recibido';
  }
  if (estado === 'preparado') {
    return 'Preparado';
  }
  return 'Entregado';
}

export function siguienteEstado(estado: PedidoEstado): PedidoEstadoInput | null {
  if (estado === 'recibido') {
    return 'preparado';
  }
  if (estado === 'preparado') {
    return 'entregado';
  }
  return null;
}

export function etiquetaSiguienteEstado(estado: PedidoEstadoInput): string {
  return estado === 'preparado' ? 'Marcar preparado' : 'Marcar entregado';
}
