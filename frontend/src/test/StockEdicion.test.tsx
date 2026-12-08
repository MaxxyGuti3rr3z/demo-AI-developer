import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import type { Producto, ProductoInput } from '../api/types';
import { makeStore } from '../store/store';

type FetchHandler = (url: string, init?: RequestInit) => Promise<Response>;
type User = ReturnType<typeof userEvent.setup>;

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function instalarFetch(handler: FetchHandler): void {
  vi.stubGlobal('fetch', vi.fn(handler));
}

function esGet(init: RequestInit | undefined): boolean {
  return (init?.method ?? 'GET') === 'GET';
}

function renderApp(): void {
  render(
    <Provider store={makeStore()}>
      <App />
    </Provider>,
  );
}

async function iniciarSesion(usuario: string, password: string): Promise<User> {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/usuario/i), usuario);
  await user.type(screen.getByLabelText(/contraseña/i), password);
  await user.click(screen.getByRole('button', { name: /ingresar/i }));
  return user;
}

function tarjetaDe(nombre: string): HTMLElement {
  const tarjeta = screen.getByText(nombre).closest('li');
  if (tarjeta === null) {
    throw new Error(`No se encontró la tarjeta de ${nombre}`);
  }
  return tarjeta;
}

function productoDePrueba(cambios: Partial<Producto> = {}): Producto {
  return {
    id: 10,
    nombre: 'Mate de calabaza',
    precio: 2500,
    stock: 2,
    cooperativaId: 1,
    ...cambios,
  };
}

function loginCooperativa(url: string, init: RequestInit | undefined): Response | null {
  if (url === '/api/auth/login' && init?.method === 'POST') {
    return jsonResponse(200, { token: 'token-cooperativa', rol: 'cooperativa' });
  }
  if (url === '/api/productos' && esGet(init)) {
    return jsonResponse(200, [productoDePrueba()]);
  }
  return null;
}

function llamadasPut(): number {
  return vi.mocked(fetch).mock.calls.filter(([, init]) => init?.method === 'PUT').length;
}

describe('stock en el catálogo del comprador', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('muestra agotado con el control deshabilitado y topa la cantidad con el stock', async () => {
    instalarFetch(async (url, init) => {
      if (url === '/api/auth/login' && init?.method === 'POST') {
        return jsonResponse(200, { token: 'token-comprador', rol: 'comprador' });
      }
      if (url === '/api/cooperativas' && esGet(init)) {
        return jsonResponse(200, [{ id: 1, nombre: 'Manos de la Quebrada' }]);
      }
      if (url === '/api/cooperativas/1/productos' && esGet(init)) {
        return jsonResponse(200, [
          productoDePrueba(),
          productoDePrueba({ id: 11, nombre: 'Cuaderno agotado', stock: 0 }),
        ]);
      }
      throw new Error(`URL no mockeada: ${url}`);
    });

    renderApp();
    const user = await iniciarSesion('comprador', 'comprador123');
    await user.click(await screen.findByRole('button', { name: /manos de la quebrada/i }));
    await screen.findByText('Mate de calabaza');

    const tarjetaAgotada = tarjetaDe('Cuaderno agotado');
    expect(within(tarjetaAgotada).getByText('Agotado')).toBeInTheDocument();
    within(tarjetaAgotada)
      .getAllByRole('button')
      .forEach((boton) => expect(boton).toBeDisabled());

    const tarjetaConStock = tarjetaDe('Mate de calabaza');
    const mas = () =>
      within(tarjetaConStock).getByRole('button', { name: /agregar una unidad/i });
    await user.click(mas());
    await user.click(mas());

    expect(mas()).toBeDisabled();
    expect(within(tarjetaConStock).getByText('2')).toBeInTheDocument();
  });
});

describe('edición de productos de la cooperativa', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('edita el stock con PUT y actualiza la lista sin recargar', async () => {
    const producto = productoDePrueba({ stock: 5 });
    instalarFetch(async (url, init) => {
      const respuestaBase = loginCooperativa(url, init);
      if (respuestaBase !== null) {
        return respuestaBase;
      }
      if (url === '/api/productos' && esGet(init)) {
        return jsonResponse(200, [producto]);
      }
      if (url === '/api/productos/10' && init?.method === 'PUT') {
        const cuerpo = JSON.parse(String(init.body)) as ProductoInput;
        return jsonResponse(200, { ...producto, ...cuerpo });
      }
      throw new Error(`URL no mockeada: ${url}`);
    });

    renderApp();
    const user = await iniciarSesion('cooperativa', 'cooperativa123');
    await user.click(await screen.findByRole('button', { name: 'Editar' }));

    const formulario = await screen.findByTestId('formulario-edicion');
    const campoStock = within(formulario).getByLabelText(/stock/i);
    await user.clear(campoStock);
    await user.type(campoStock, '8');
    await user.click(within(formulario).getByRole('button', { name: /guardar cambios/i }));

    expect(await screen.findByText('Stock: 8')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(
      '/api/productos/10',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ nombre: 'Mate de calabaza', precio: 2500, stock: 8 }),
      }),
    );
    const lecturas = vi
      .mocked(fetch)
      .mock.calls.filter(([url, init]) => url === '/api/productos' && esGet(init));
    expect(lecturas).toHaveLength(1);
  });

  it('valida los datos antes de enviar la edición', async () => {
    instalarFetch(async (url, init) => {
      const respuestaBase = loginCooperativa(url, init);
      if (respuestaBase !== null) {
        return respuestaBase;
      }
      throw new Error(`URL no mockeada: ${url}`);
    });

    renderApp();
    const user = await iniciarSesion('cooperativa', 'cooperativa123');
    await user.click(await screen.findByRole('button', { name: 'Editar' }));

    const formulario = await screen.findByTestId('formulario-edicion');
    const campoNombre = within(formulario).getByLabelText(/nombre/i);
    await user.clear(campoNombre);
    await user.type(campoNombre, '   ');
    await user.click(within(formulario).getByRole('button', { name: /guardar cambios/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/ingresá un nombre/i);
    expect(llamadasPut()).toBe(0);
  });

  it('muestra el mensaje del backend cuando falla la edición', async () => {
    instalarFetch(async (url, init) => {
      const respuestaBase = loginCooperativa(url, init);
      if (respuestaBase !== null) {
        return respuestaBase;
      }
      if (url === '/api/productos/10' && init?.method === 'PUT') {
        return jsonResponse(400, { codigo: 400, mensaje: 'Datos inválidos: precio menor a 0' });
      }
      throw new Error(`URL no mockeada: ${url}`);
    });

    renderApp();
    const user = await iniciarSesion('cooperativa', 'cooperativa123');
    await user.click(await screen.findByRole('button', { name: 'Editar' }));

    const formulario = await screen.findByTestId('formulario-edicion');
    const campoStock = within(formulario).getByLabelText(/stock/i);
    await user.clear(campoStock);
    await user.type(campoStock, '7');
    await user.click(within(formulario).getByRole('button', { name: /guardar cambios/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/datos inválidos/i);
    expect(within(tarjetaDe('Mate de calabaza')).getByText('Stock: 2')).toBeInTheDocument();
  });
});
