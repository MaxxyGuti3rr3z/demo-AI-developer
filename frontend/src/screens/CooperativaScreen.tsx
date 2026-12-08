import { useEffect, useState, type FormEvent } from 'react';

import type { Producto } from '../api/types';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  cargarMisProductos,
  crearProducto,
  editarProducto,
  limpiarErrorEdicion,
} from '../store/productosSlice';
import { formatearMonto } from '../utils/format';

interface CooperativaScreenProps {
  token: string;
}

interface EdicionProducto {
  id: number;
  nombre: string;
  precio: string;
  stock: string;
}

export function CooperativaScreen({ token }: CooperativaScreenProps) {
  const dispatch = useAppDispatch();
  const { items, cargando, error, creando, errorCreacion, editandoId, errorEdicion } =
    useAppSelector((state) => state.productos);

  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [stock, setStock] = useState('');
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  const [editando, setEditando] = useState<EdicionProducto | null>(null);
  const [errorValidacionEdicion, setErrorValidacionEdicion] = useState<string | null>(null);
  const [exitoEdicion, setExitoEdicion] = useState<string | null>(null);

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

  function handleEditar(producto: Producto) {
    setExitoEdicion(null);
    setErrorValidacionEdicion(null);
    dispatch(limpiarErrorEdicion());
    setEditando({
      id: producto.id,
      nombre: producto.nombre,
      precio: String(producto.precio),
      stock: String(producto.stock),
    });
  }

  function handleCancelarEdicion() {
    setEditando(null);
    setErrorValidacionEdicion(null);
    setExitoEdicion(null);
    dispatch(limpiarErrorEdicion());
  }

  function cambiarCampoEdicion(campo: 'nombre' | 'precio' | 'stock', valor: string) {
    setEditando((actual) => (actual === null ? null : { ...actual, [campo]: valor }));
  }

  async function handleGuardarEdicion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editando === null) {
      return;
    }

    const precioNumero = Number(editando.precio);
    const stockNumero = Number(editando.stock);

    if (editando.nombre.trim() === '') {
      setErrorValidacionEdicion('Ingresá un nombre para el producto.');
      return;
    }
    if (!Number.isFinite(precioNumero) || precioNumero < 0) {
      setErrorValidacionEdicion('El precio debe ser un número mayor o igual a 0.');
      return;
    }
    if (!Number.isInteger(stockNumero) || stockNumero < 0) {
      setErrorValidacionEdicion('El stock debe ser un entero mayor o igual a 0.');
      return;
    }

    setErrorValidacionEdicion(null);
    setExitoEdicion(null);
    const resultado = await dispatch(
      editarProducto({
        token,
        id: editando.id,
        input: { nombre: editando.nombre.trim(), precio: precioNumero, stock: stockNumero },
      }),
    );

    if (editarProducto.fulfilled.match(resultado)) {
      setEditando(null);
      setExitoEdicion('Producto actualizado.');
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
            <li key={producto.id} className="tarjeta" data-testid={`producto-${producto.id}`}>
              <div className="tarjeta-fila">
                <strong>{producto.nombre}</strong>
                <span>{formatearMonto(producto.precio)}</span>
              </div>
              <span className="detalle">Stock: {producto.stock}</span>
              <button
                type="button"
                className="boton-secundario"
                onClick={() => handleEditar(producto)}
                disabled={editandoId === producto.id}
              >
                Editar
              </button>
            </li>
          ))}
        </ul>
      </section>

      {editando !== null && (
        <section className="seccion">
          <h2>Editar producto</h2>
          <form
            className="formulario"
            data-testid="formulario-edicion"
            onSubmit={handleGuardarEdicion}
          >
            <label className="campo">
              <span>Nombre</span>
              <input
                value={editando.nombre}
                onChange={(event) => cambiarCampoEdicion('nombre', event.target.value)}
                required
              />
            </label>
            <label className="campo">
              <span>Precio</span>
              <input
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={editando.precio}
                onChange={(event) => cambiarCampoEdicion('precio', event.target.value)}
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
                value={editando.stock}
                onChange={(event) => cambiarCampoEdicion('stock', event.target.value)}
                required
              />
            </label>
            {errorValidacionEdicion !== null && (
              <p className="mensaje-error" role="alert">
                {errorValidacionEdicion}
              </p>
            )}
            {errorEdicion !== null && (
              <p className="mensaje-error" role="alert">
                {errorEdicion.mensaje}
              </p>
            )}
            <div className="fila-botones">
              <button type="submit" className="boton-principal" disabled={editandoId !== null}>
                {editandoId !== null ? 'Guardando…' : 'Guardar cambios'}
              </button>
              <button
                type="button"
                className="boton-secundario"
                onClick={handleCancelarEdicion}
                disabled={editandoId !== null}
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
      )}

      {exitoEdicion !== null && (
        <p className="mensaje-exito" role="status">
          {exitoEdicion}
        </p>
      )}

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
