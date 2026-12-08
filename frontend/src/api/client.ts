import type {
  ApiErrorInfo,
  CooperativaResumen,
  LoginRequest,
  LoginResponse,
  Pedido,
  PedidoEstadoInput,
  PedidoInput,
  Producto,
  ProductoInput,
  Ventas,
} from './types';

const API_BASE = '/api';

export class ApiError extends Error {
  readonly codigo: number;

  constructor(codigo: number, mensaje: string) {
    super(mensaje);
    this.name = 'ApiError';
    this.codigo = codigo;
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorInfo {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { codigo, mensaje } = value as Record<string, unknown>;
  return typeof codigo === 'number' && typeof mensaje === 'string';
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  token?: string;
  body?: unknown;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', token, body } = options;
  const headers: Record<string, string> = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token !== undefined) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      0,
      'No se pudo conectar con el servidor. Revisá tu conexión e intentá de nuevo.',
    );
  }

  if (response.status === 204) {
    return undefined as unknown as T;
  }

  const texto = await response.text();
  let data: unknown = null;
  if (texto !== '') {
    try {
      data = JSON.parse(texto) as unknown;
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (isApiErrorBody(data)) {
      throw new ApiError(data.codigo, data.mensaje);
    }
    throw new ApiError(response.status, `Error ${response.status} al procesar la solicitud.`);
  }

  return data as T;
}

export function toApiErrorInfo(error: unknown): ApiErrorInfo {
  if (error instanceof ApiError) {
    return { codigo: error.codigo, mensaje: error.message };
  }
  if (error instanceof Error) {
    return { codigo: 0, mensaje: error.message };
  }
  return { codigo: 0, mensaje: 'Ocurrió un error inesperado.' };
}

export const api = {
  login: (input: LoginRequest): Promise<LoginResponse> =>
    request<LoginResponse>('/auth/login', { method: 'POST', body: input }),

  listarMisProductos: (token: string): Promise<Producto[]> =>
    request<Producto[]>('/productos', { token }),

  crearProducto: (token: string, input: ProductoInput): Promise<Producto> =>
    request<Producto>('/productos', { method: 'POST', token, body: input }),

  editarProducto: (token: string, id: number, input: ProductoInput): Promise<Producto> =>
    request<Producto>(`/productos/${id}`, { method: 'PUT', token, body: input }),

  listarCooperativas: (token: string): Promise<CooperativaResumen[]> =>
    request<CooperativaResumen[]>('/cooperativas', { token }),

  listarProductosDeCooperativa: (token: string, cooperativaId: number): Promise<Producto[]> =>
    request<Producto[]>(`/cooperativas/${cooperativaId}/productos`, { token }),

  crearPedido: (token: string, input: PedidoInput): Promise<Pedido> =>
    request<Pedido>('/pedidos', { method: 'POST', token, body: input }),

  listarPedidos: (token: string): Promise<Pedido[]> => request<Pedido[]>('/pedidos', { token }),

  cambiarEstadoPedido: (
    token: string,
    id: number,
    estado: PedidoEstadoInput,
  ): Promise<Pedido> =>
    request<Pedido>(`/pedidos/${id}/estado`, { method: 'PATCH', token, body: { estado } }),

  obtenerVentas: (token: string): Promise<Ventas> => request<Ventas>('/ventas', { token }),
};
