import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import type { Pedido } from '../api/types';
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

function pedidoDePrueba(cambios: Partial<Pedido> = {}): Pedido {
  return {
    id: 7,
    cooperativaId: 1,
    estado: 'recibido',
    creadoEn: '2026-12-08T00:00:00.000Z',
    preparadoEn: null,
    entregadoEn: null,
    items: [{ productoId: 10, cantidad: 2, precioUnitario: 2500 }],
    total: 5000,
    ...cambios,
  };
}

function loginCooperativa(url: string, init: RequestInit | undefined): Response | null {
  if (url === '/api/auth/login' && init?.method === 'POST') {
    return jsonResponse(200, { token: 'token-cooperativa', rol: 'cooperativa' });
  }
  if (url === '/api/productos' && esGet(init)) {
    return jsonResponse(200, []);
  }
  return null;
}

describe('nivel 2: pedidos y ventas', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('avanza el estado de un pedido y lo actualiza en pantalla', async () => {
    const inicial = pedidoDePrueba();
    const actualizado = pedidoDePrueba({
      estado: 'preparado',
      preparadoEn: '2026-12-08T01:00:00.000Z',
    });

    instalarFetch(async (url, init) => {
      const respuestaBase = loginCooperativa(url, init);
      if (respuestaBase !== null) {
        return respuestaBase;
      }
      if (url === '/api/pedidos' && esGet(init)) {
        return jsonResponse(200, [inicial]);
      }
      if (url === '/api/pedidos/7/estado' && init?.method === 'PATCH') {
        return jsonResponse(200, actualizado);
      }
      throw new Error(`URL no mockeada: ${url}`);
    });

    renderApp();
    const user = await iniciarSesion('cooperativa', 'cooperativa123');
    await user.click(await screen.findByRole('button', { name: 'Pedidos' }));

    const tarjeta = await screen.findByTestId('pedido-7');
    expect(within(tarjeta).getByText('Recibido')).toBeInTheDocument();

    await user.click(within(tarjeta).getByRole('button', { name: /marcar preparado/i }));

    expect(await within(tarjeta).findByText('Preparado')).toBeInTheDocument();
    expect(within(tarjeta).getByText(/preparado:/i)).toBeInTheDocument();
    expect(within(tarjeta).queryByRole('button', { name: /marcar preparado/i })).toBeNull();
    expect(fetch).toHaveBeenCalledWith(
      '/api/pedidos/7/estado',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ estado: 'preparado' }),
      }),
    );
  });

  it('muestra un mensaje claro cuando el backend responde 409 al cambiar el estado', async () => {
    instalarFetch(async (url, init) => {
      const respuestaBase = loginCooperativa(url, init);
      if (respuestaBase !== null) {
        return respuestaBase;
      }
      if (url === '/api/pedidos' && esGet(init)) {
        return jsonResponse(200, [pedidoDePrueba()]);
      }
      if (url === '/api/pedidos/7/estado' && init?.method === 'PATCH') {
        return jsonResponse(409, { codigo: 409, mensaje: 'Transición no permitida' });
      }
      throw new Error(`URL no mockeada: ${url}`);
    });

    renderApp();
    const user = await iniciarSesion('cooperativa', 'cooperativa123');
    await user.click(await screen.findByRole('button', { name: 'Pedidos' }));

    const tarjeta = await screen.findByTestId('pedido-7');
    await user.click(within(tarjeta).getByRole('button', { name: /marcar preparado/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/transición no permitida/i);
    expect(within(tarjeta).getByText('Recibido')).toBeInTheDocument();
  });

  it('muestra el panel de ventas por producto y por mes', async () => {
    instalarFetch(async (url, init) => {
      const respuestaBase = loginCooperativa(url, init);
      if (respuestaBase !== null) {
        return respuestaBase;
      }
      if (url === '/api/ventas' && esGet(init)) {
        return jsonResponse(200, {
          porProducto: [{ productoId: 10, nombre: 'Mate de calabaza', cantidad: 3, monto: 7500 }],
          porMes: [{ mes: '2026-01', cantidad: 3, monto: 7500 }],
        });
      }
      throw new Error(`URL no mockeada: ${url}`);
    });

    renderApp();
    const user = await iniciarSesion('cooperativa', 'cooperativa123');
    await user.click(await screen.findByRole('button', { name: 'Ventas' }));

    expect(await screen.findByText(/mate de calabaza/i)).toBeInTheDocument();
    expect(screen.getByText(/2026-01/i)).toBeInTheDocument();
    expect(screen.getAllByText('$ 7.500,00')).toHaveLength(2);
  });

  it('muestra un mensaje cuando no hay ventas', async () => {
    instalarFetch(async (url, init) => {
      const respuestaBase = loginCooperativa(url, init);
      if (respuestaBase !== null) {
        return respuestaBase;
      }
      if (url === '/api/ventas' && esGet(init)) {
        return jsonResponse(200, { porProducto: [], porMes: [] });
      }
      throw new Error(`URL no mockeada: ${url}`);
    });

    renderApp();
    const user = await iniciarSesion('cooperativa', 'cooperativa123');
    await user.click(await screen.findByRole('button', { name: 'Ventas' }));

    expect(await screen.findByText(/todavía no hay ventas/i)).toBeInTheDocument();
  });

  it('muestra los pedidos del comprador con su estado y total', async () => {
    instalarFetch(async (url, init) => {
      if (url === '/api/auth/login' && init?.method === 'POST') {
        return jsonResponse(200, { token: 'token-comprador', rol: 'comprador' });
      }
      if (url === '/api/cooperativas' && esGet(init)) {
        return jsonResponse(200, [{ id: 1, nombre: 'Manos de la Quebrada' }]);
      }
      if (url === '/api/pedidos' && esGet(init)) {
        return jsonResponse(200, [
          pedidoDePrueba({ id: 9, estado: 'preparado', total: 5000 }),
        ]);
      }
      throw new Error(`URL no mockeada: ${url}`);
    });

    renderApp();
    const user = await iniciarSesion('comprador', 'comprador123');
    await user.click(await screen.findByRole('button', { name: 'Mis pedidos' }));

    const tarjeta = await screen.findByTestId('pedido-9');
    expect(within(tarjeta).getByText('Preparado')).toBeInTheDocument();
    expect(within(tarjeta).getByText(/5\.000,00/)).toBeInTheDocument();
  });
});
