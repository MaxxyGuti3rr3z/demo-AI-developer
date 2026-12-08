import { useEffect } from 'react';

import { useAppDispatch, useAppSelector } from '../store/hooks';
import { cargarVentas } from '../store/ventasSlice';
import { formatearMonto } from '../utils/format';

interface VentasScreenProps {
  token: string;
}

export function VentasScreen({ token }: VentasScreenProps) {
  const dispatch = useAppDispatch();
  const { datos, estado, error } = useAppSelector((state) => state.ventas);

  useEffect(() => {
    void dispatch(cargarVentas(token));
  }, [dispatch, token]);

  const sinVentas =
    datos !== null && datos.porProducto.length === 0 && datos.porMes.length === 0;

  return (
    <main className="pantalla">
      {estado === 'cargando' && <p className="ayuda">Cargando ventas…</p>}
      {error !== null && (
        <div className="mensaje-error" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="boton-secundario"
            onClick={() => void dispatch(cargarVentas(token))}
          >
            Reintentar
          </button>
        </div>
      )}
      {sinVentas && (
        <p className="ayuda" role="status">
          Todavía no hay ventas.
        </p>
      )}
      {datos !== null && !sinVentas && (
        <>
          <section className="seccion">
            <h2>Ventas por producto</h2>
            <ul className="lista-ventas">
              {datos.porProducto.map((venta) => (
                <li key={venta.productoId} className="tarjeta-fila">
                  <span>
                    {venta.nombre} · {venta.cantidad} u.
                  </span>
                  <span>{formatearMonto(venta.monto)}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="seccion">
            <h2>Ventas por mes</h2>
            <ul className="lista-ventas">
              {datos.porMes.map((venta) => (
                <li key={venta.mes} className="tarjeta-fila">
                  <span>
                    {venta.mes} · {venta.cantidad} u.
                  </span>
                  <span>{formatearMonto(venta.monto)}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </main>
  );
}
