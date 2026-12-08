import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { makeStore } from '../store/store';

type FetchHandler = (url: string, init?: RequestInit) => Promise<Response>;

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function instalarFetch(handler: FetchHandler): void {
  vi.stubGlobal('fetch', vi.fn(handler));
}

function renderApp(): void {
  render(
    <Provider store={makeStore()}>
      <App />
    </Provider>,
  );
}

async function iniciarSesionComoComprador(
  user: ReturnType<typeof userEvent.setup>,
): Promise<void> {
  await user.type(screen.getByLabelText(/usuario/i), 'comprador');
  await user.type(screen.getByLabelText(/contraseña/i), 'comprador123');
  await user.click(screen.getByRole('button', { name: /ingresar/i }));
}

describe('flujo de comprador', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('permite iniciar sesión, armar un pedido y ver el total', async () => {
    instalarFetch(async (url, init) => {
      if (url === '/api/auth/login' && init?.method === 'POST') {
        return jsonResponse(200, { token: 'token-comprador', rol: 'comprador' });
      }
      if (url === '/api/cooperativas') {
        return jsonResponse(200, [{ id: 1, nombre: 'Manos de la Quebrada' }]);
      }
      if (url === '/api/cooperativas/1/productos') {
        return jsonResponse(200, [
          { id: 10, nombre: 'Mate de calabaza', precio: 2500, stock: 3, cooperativaId: 1 },
        ]);
      }
      if (url === '/api/pedidos' && init?.method === 'POST') {
        return jsonResponse(201, {
          id: 7,
          cooperativaId: 1,
          estado: 'recibido',
          creadoEn: '2026-12-08T00:00:00.000Z',
          preparadoEn: null,
          entregadoEn: null,
          items: [{ productoId: 10, cantidad: 1, precioUnitario: 2500 }],
          total: 2500,
        });
      }
      throw new Error(`URL no mockeada: ${url}`);
    });

    renderApp();
    const user = userEvent.setup();

    await iniciarSesionComoComprador(user);

    await user.click(await screen.findByRole('button', { name: /manos de la quebrada/i }));
    await screen.findByText('Mate de calabaza');
    await user.click(screen.getByRole('button', { name: /agregar una unidad/i }));

    await user.click(await screen.findByRole('button', { name: /confirmar pedido/i }));

    expect(await screen.findByText(/pedido #7/i)).toBeInTheDocument();
    expect(screen.getByTestId('pedido-total')).toHaveTextContent('2.500,00');
  });

  it('muestra un mensaje claro cuando el backend responde 409 por stock', async () => {
    instalarFetch(async (url, init) => {
      if (url === '/api/auth/login' && init?.method === 'POST') {
        return jsonResponse(200, { token: 'token-comprador', rol: 'comprador' });
      }
      if (url === '/api/cooperativas') {
        return jsonResponse(200, [{ id: 1, nombre: 'Manos de la Quebrada' }]);
      }
      if (url === '/api/cooperativas/1/productos') {
        return jsonResponse(200, [
          { id: 10, nombre: 'Mate de calabaza', precio: 2500, stock: 1, cooperativaId: 1 },
        ]);
      }
      if (url === '/api/pedidos' && init?.method === 'POST') {
        return jsonResponse(409, { codigo: 409, mensaje: 'Stock insuficiente' });
      }
      throw new Error(`URL no mockeada: ${url}`);
    });

    renderApp();
    const user = userEvent.setup();

    await iniciarSesionComoComprador(user);

    await user.click(await screen.findByRole('button', { name: /manos de la quebrada/i }));
    await screen.findByText('Mate de calabaza');

    await user.click(screen.getByRole('button', { name: /agregar una unidad/i }));
    await user.click(screen.getByRole('button', { name: /agregar una unidad/i }));

    await user.click(await screen.findByRole('button', { name: /confirmar pedido/i }));

    expect(await screen.findByText(/no hay stock suficiente/i)).toBeInTheDocument();
  });
});
