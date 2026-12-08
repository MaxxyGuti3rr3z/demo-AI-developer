import { useEffect } from 'react';

import { useAppDispatch, useAppSelector } from '../store/hooks';
import { cambiarEstado, cargarPedidos, limpiarErrorCambio } from '../store/pedidosSlice';
import { formatearFecha, formatearMonto } from '../utils/format';
import {
  etiquetaEstado,
  etiquetaSiguienteEstado,
  ordenarPedidos,
  siguienteEstado,
} from '../utils/pedidos';

interface PedidosCooperativaScreenProps {
  token: string;
}

export function PedidosCooperativaScreen({ token }: PedidosCooperativaScreenProps) {
  const dispatch = useAppDispatch();
  const { items, estado, error, actualizandoId, errorCambio } = useAppSelector(
    (state) => state.pedidos,
  );

  useEffect(() => {
    void dispatch(cargarPedidos(token));
    return () => {
      dispatch(limpiarErrorCambio());
    };
  }, [dispatch, token]);

  const mensajeErrorCambio =
    errorCambio === null
      ? null
      : errorCambio.codigo === 409
        ? `Transición no permitida: ${errorCambio.mensaje}`
        : errorCambio.mensaje;

  return (
    <main className="pantalla">
      <section className="seccion">
        <h2>Pedidos de la cooperativa</h2>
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
          <p className="ayuda">Todavía no hay pedidos.</p>
        )}
        {mensajeErrorCambio !== null && (
          <p className="mensaje-error" role="alert">
            {mensajeErrorCambio}
          </p>
        )}
        <ul className="lista-pedidos">
          {ordenarPedidos(items).map((pedido) => {
            const proximo = siguienteEstado(pedido.estado);
            const actualizando = actualizandoId === pedido.id;
            return (
              <li key={pedido.id} className="tarjeta" data-testid={`pedido-${pedido.id}`}>
                <div className="tarjeta-fila">
                  <strong>Pedido #{pedido.id}</strong>
                  <span className="etiqueta-estado">{etiquetaEstado(pedido.estado)}</span>
                </div>
                <span className="detalle">Creado: {formatearFecha(pedido.creadoEn)}</span>
                {pedido.preparadoEn !== null && (
                  <span className="detalle">Preparado: {formatearFecha(pedido.preparadoEn)}</span>
                )}
                {pedido.entregadoEn !== null && (
                  <span className="detalle">Entregado: {formatearFecha(pedido.entregadoEn)}</span>
                )}
                <ul className="lista-items">
                  {pedido.items.map((item) => (
                    <li key={item.productoId} className="tarjeta-fila">
                      <span>
                        Producto #{item.productoId} × {item.cantidad}
                      </span>
                      <span>{formatearMonto(item.cantidad * item.precioUnitario)}</span>
                    </li>
                  ))}
                </ul>
                <p className="total">Total: {formatearMonto(pedido.total)}</p>
                {proximo !== null && (
                  <button
                    type="button"
                    className="boton-principal"
                    disabled={actualizando}
                    onClick={() =>
                      void dispatch(cambiarEstado({ token, id: pedido.id, estado: proximo }))
                    }
                  >
                    {actualizando ? 'Actualizando…' : etiquetaSiguienteEstado(proximo)}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
