import { useEffect } from 'react';

import { CantidadControl } from '../components/CantidadControl';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  cargarCooperativas,
  cargarProductosDeCooperativa,
  crearPedido,
  elegirCooperativa,
  reiniciarCompra,
  reiniciarPedido,
  setCantidad,
  vaciarCarrito,
} from '../store/compradorSlice';
import { formatearMonto } from '../utils/format';

interface CompradorScreenProps {
  token: string;
}

export function CompradorScreen({ token }: CompradorScreenProps) {
  const dispatch = useAppDispatch();
  const {
    cooperativas,
    cooperativasEstado,
    cooperativasError,
    cooperativaId,
    productos,
    productosEstado,
    productosError,
    cantidades,
    pedido,
    creandoPedido,
    pedidoError,
  } = useAppSelector((state) => state.comprador);

  useEffect(() => {
    dispatch(reiniciarCompra());
    void dispatch(cargarCooperativas(token));
  }, [dispatch, token]);

  const cooperativaSeleccionada =
    cooperativas.find((cooperativa) => cooperativa.id === cooperativaId) ?? null;

  const itemsSeleccionados = productos
    .map((producto) => ({ producto, cantidad: cantidades[producto.id] ?? 0 }))
    .filter(({ cantidad }) => cantidad > 0);

  const total = itemsSeleccionados.reduce(
    (acumulado, { producto, cantidad }) => acumulado + producto.precio * cantidad,
    0,
  );

  const mensajePedidoError =
    pedidoError === null
      ? null
      : pedidoError.codigo === 409
        ? 'No hay stock suficiente para completar el pedido. Ajustá las cantidades y volvé a intentar.'
        : pedidoError.mensaje;

  function handleElegirCooperativa(id: number) {
    dispatch(elegirCooperativa(id));
    void dispatch(cargarProductosDeCooperativa({ token, cooperativaId: id }));
  }

  async function handleConfirmar() {
    if (cooperativaId === null || itemsSeleccionados.length === 0) {
      return;
    }

    const resultado = await dispatch(
      crearPedido({
        token,
        input: {
          cooperativaId,
          items: itemsSeleccionados.map(({ producto, cantidad }) => ({
            productoId: producto.id,
            cantidad,
          })),
        },
      }),
    );

    if (crearPedido.fulfilled.match(resultado)) {
      dispatch(vaciarCarrito());
      void dispatch(cargarProductosDeCooperativa({ token, cooperativaId }));
    }
  }

  return (
    <main className="pantalla">
      <section className="seccion">
        <h2>Elegí una cooperativa</h2>
        {cooperativasEstado === 'cargando' && <p className="ayuda">Cargando cooperativas…</p>}
        {cooperativasError !== null && (
          <div className="mensaje-error" role="alert">
            <p>{cooperativasError}</p>
            <button
              type="button"
              className="boton-secundario"
              onClick={() => void dispatch(cargarCooperativas(token))}
            >
              Reintentar
            </button>
          </div>
        )}
        <ul className="lista-cooperativas">
          {cooperativas.map((cooperativa) => (
            <li key={cooperativa.id}>
              <button
                type="button"
                className={
                  cooperativa.id === cooperativaId ? 'boton-cooperativa activo' : 'boton-cooperativa'
                }
                onClick={() => handleElegirCooperativa(cooperativa.id)}
              >
                {cooperativa.nombre}
              </button>
            </li>
          ))}
        </ul>
      </section>

      {cooperativaId !== null && (
        <section className="seccion">
          <h2>
            Productos
            {cooperativaSeleccionada !== null ? ` de ${cooperativaSeleccionada.nombre}` : ''}
          </h2>
          {productosEstado === 'cargando' && <p className="ayuda">Cargando productos…</p>}
          {productosError !== null && (
            <p className="mensaje-error" role="alert">
              {productosError}
            </p>
          )}
          {productosEstado !== 'cargando' && productosError === null && productos.length === 0 && (
            <p className="ayuda">Esta cooperativa no tiene productos disponibles.</p>
          )}
          <ul className="lista-productos">
            {productos.map((producto) => {
              const cantidad = cantidades[producto.id] ?? 0;
              const agotado = producto.stock === 0;
              return (
                <li key={producto.id} className="tarjeta">
                  <div className="tarjeta-fila">
                    <strong>{producto.nombre}</strong>
                    <span>{formatearMonto(producto.precio)}</span>
                  </div>
                  {agotado ? (
                    <span className="etiqueta-agotado">Agotado</span>
                  ) : (
                    <span className="detalle">Stock disponible: {producto.stock}</span>
                  )}
                  <CantidadControl
                    cantidad={cantidad}
                    max={producto.stock}
                    disabled={agotado}
                    onCambiar={(nueva) =>
                      dispatch(setCantidad({ productoId: producto.id, cantidad: nueva }))
                    }
                  />
                  {cantidad > producto.stock && (
                    <p className="mensaje-aviso">Elegiste más que el stock disponible.</p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {cooperativaId !== null && itemsSeleccionados.length > 0 && (
        <section className="seccion">
          <h2>Tu pedido</h2>
          <ul className="lista-items">
            {itemsSeleccionados.map(({ producto, cantidad }) => (
              <li key={producto.id} className="tarjeta-fila">
                <span>
                  {producto.nombre} × {cantidad}
                </span>
                <span>{formatearMonto(producto.precio * cantidad)}</span>
              </li>
            ))}
          </ul>
          <p className="total">Total estimado: {formatearMonto(total)}</p>
          {mensajePedidoError !== null && (
            <p className="mensaje-error" role="alert">
              {mensajePedidoError}
            </p>
          )}
          <button
            type="button"
            className="boton-principal"
            onClick={() => void handleConfirmar()}
            disabled={creandoPedido}
          >
            {creandoPedido ? 'Confirmando…' : 'Confirmar pedido'}
          </button>
        </section>
      )}

      {pedido !== null && (
        <section className="seccion tarjeta-exito" role="status">
          <h2>Pedido #{pedido.id} creado</h2>
          <p className="ayuda">Estado: {pedido.estado}</p>
          <ul className="lista-items">
            {pedido.items.map((item) => {
              const producto = productos.find((candidato) => candidato.id === item.productoId);
              const nombre = producto?.nombre ?? `Producto #${item.productoId}`;
              return (
                <li key={item.productoId} className="tarjeta-fila">
                  <span>
                    {nombre} × {item.cantidad}
                  </span>
                  <span>{formatearMonto(item.cantidad * item.precioUnitario)}</span>
                </li>
              );
            })}
          </ul>
          <p className="total" data-testid="pedido-total">
            Total: {formatearMonto(pedido.total)}
          </p>
          <button
            type="button"
            className="boton-secundario"
            onClick={() => dispatch(reiniciarPedido())}
          >
            Armar otro pedido
          </button>
        </section>
      )}
    </main>
  );
}
