import { useEffect } from 'react';

import { useAppDispatch, useAppSelector } from '../store/hooks';
import { cargarPedidos } from '../store/pedidosSlice';
import { formatearFecha, formatearMonto } from '../utils/format';
import { etiquetaEstado, ordenarPedidos } from '../utils/pedidos';

interface MisPedidosScreenProps {
  token: string;
}

export function MisPedidosScreen({ token }: MisPedidosScreenProps) {
  const dispatch = useAppDispatch();
  const { items, estado, error } = useAppSelector((state) => state.pedidos);

  useEffect(() => {
    void dispatch(cargarPedidos(token));
  }, [dispatch, token]);

  return (
    <main className="pantalla">
      <section className="seccion">
        <h2>Mis pedidos</h2>
        {estado === 'cargando' && <p className="ayuda">Cargando pedidos…</p>}
        {error !== null && (
          <div className="mensaje-error" role="alert">
            <p>{error}</p>
            <button
              type="button"
              className="boton-secundario"
              onClick={() => void dispatch(cargarPedidos(token))}
            >
              Reintentar
            </button>
          </div>
        )}
        {estado !== 'cargando' && error === null && items.length === 0 && (
          <p className="ayuda">Todavía no hiciste pedidos.</p>
        )}
        <ul className="lista-pedidos">
          {ordenarPedidos(items).map((pedido) => (
            <li key={pedido.id} className="tarjeta" data-testid={`pedido-${pedido.id}`}>
              <div className="tarjeta-fila">
                <strong>Pedido #{pedido.id}</strong>
                <span className="etiqueta-estado">{etiquetaEstado(pedido.estado)}</span>
              </div>
              <span className="detalle">Creado: {formatearFecha(pedido.creadoEn)}</span>
              <p className="total">Total: {formatearMonto(pedido.total)}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
