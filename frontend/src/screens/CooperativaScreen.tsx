import { useEffect, useState, type FormEvent } from 'react';

import { useAppDispatch, useAppSelector } from '../store/hooks';
import { cargarMisProductos, crearProducto } from '../store/productosSlice';
import { formatearMonto } from '../utils/format';

interface CooperativaScreenProps {
  token: string;
}

export function CooperativaScreen({ token }: CooperativaScreenProps) {
  const dispatch = useAppDispatch();
  const { items, cargando, error, creando, errorCreacion } = useAppSelector(
    (state) => state.productos,
  );

  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [stock, setStock] = useState('');
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  useEffect(() => {
    void dispatch(cargarMisProductos(token));
  }, [dispatch, token]);

  async function handleCrear(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setExito(null);

    const precioNumero = Number(precio);
    const stockNumero = Number(stock);

    if (nombre.trim() === '') {
      setErrorFormulario('Ingresá un nombre para el producto.');
      return;
    }
    if (!Number.isFinite(precioNumero) || precioNumero < 0) {
      setErrorFormulario('El precio debe ser un número mayor o igual a 0.');
      return;
    }
    if (!Number.isInteger(stockNumero) || stockNumero < 0) {
      setErrorFormulario('El stock debe ser un entero mayor o igual a 0.');
      return;
    }

    setErrorFormulario(null);
    const resultado = await dispatch(
      crearProducto({
        token,
        input: { nombre: nombre.trim(), precio: precioNumero, stock: stockNumero },
      }),
    );

    if (crearProducto.fulfilled.match(resultado)) {
      setNombre('');
      setPrecio('');
      setStock('');
      setExito('Producto creado.');
    }
  }

  return (
    <main className="pantalla">
      <section className="seccion">
        <h2>Mis productos</h2>
        {cargando && <p className="ayuda">Cargando productos…</p>}
        {error !== null && (
          <p className="mensaje-error" role="alert">
            {error}
          </p>
        )}
        {!cargando && error === null && items.length === 0 && (
          <p className="ayuda">Todavía no cargaste productos.</p>
        )}
        <ul className="lista-productos">
          {items.map((producto) => (
            <li key={producto.id} className="tarjeta">
              <div className="tarjeta-fila">
                <strong>{producto.nombre}</strong>
                <span>{formatearMonto(producto.precio)}</span>
              </div>
              <span className="detalle">Stock: {producto.stock}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="seccion">
        <h2>Crear producto</h2>
        <form className="formulario" onSubmit={handleCrear}>
          <label className="campo">
            <span>Nombre</span>
            <input value={nombre} onChange={(event) => setNombre(event.target.value)} required />
          </label>
          <label className="campo">
            <span>Precio</span>
            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={precio}
              onChange={(event) => setPrecio(event.target.value)}
              required
            />
          </label>
          <label className="campo">
            <span>Stock</span>
            <input
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={stock}
              onChange={(event) => setStock(event.target.value)}
              required
            />
          </label>
          {errorFormulario !== null && (
            <p className="mensaje-error" role="alert">
              {errorFormulario}
            </p>
          )}
          {errorCreacion !== null && (
            <p className="mensaje-error" role="alert">
              {errorCreacion}
            </p>
          )}
          {exito !== null && (
            <p className="mensaje-exito" role="status">
              {exito}
            </p>
          )}
          <button type="submit" className="boton-principal" disabled={creando}>
            {creando ? 'Creando…' : 'Crear producto'}
          </button>
        </form>
      </section>
    </main>
  );
}
