import express, { type NextFunction, type Request, type Response } from 'express';

import { signToken, verifyPassword, type Rol } from './auth.js';
import {
  cooperativaExiste,
  createProducto,
  deleteProducto,
  getCooperativaIdDeUsuario,
  isProductoInput,
  listCooperativas,
  listProductos,
  updateProducto,
} from './catalog.js';
import type { Db } from './db.js';
import { authenticate, authorize } from './middleware/auth.js';
import {
  cambiarEstadoPedido,
  createPedido,
  esPedidoEstado,
  isAvanceEstadoInput,
  isPedidoInput,
  listPedidosDeComprador,
  listPedidosDeCooperativa,
  type PedidoEstado,
} from './orders.js';
import { getVentas } from './sales.js';

interface UsuarioRow {
  id: number;
  usuario: string;
  password_hash: string;
  rol: Rol;
  cooperativa_id: number | null;
}

interface LoginBody {
  usuario: string;
  password: string;
}

function isLoginBody(body: unknown): body is LoginBody {
  if (typeof body !== 'object' || body === null) {
    return false;
  }
  const { usuario, password } = body as Record<string, unknown>;
  return (
    typeof usuario === 'string' &&
    usuario.trim().length > 0 &&
    typeof password === 'string' &&
    password.length > 0
  );
}

function findUserByUsuario(db: Db, usuario: string): UsuarioRow | undefined {
  const statement = db.prepare(
    'SELECT id, usuario, password_hash, rol, cooperativa_id FROM usuarios WHERE usuario = ?'
  );
  return statement.get(usuario) as UsuarioRow | undefined;
}

function parseId(value: string | string[]): number | undefined {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return undefined;
  }
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return undefined;
  }
  return id;
}

function resolveCooperativaId(db: Db, req: Request, res: Response): number | undefined {
  if (req.user === undefined) {
    res.status(401).json({ codigo: 401, mensaje: 'Token requerido' });
    return undefined;
  }

  const cooperativaId = getCooperativaIdDeUsuario(db, req.user.id);
  if (cooperativaId === undefined) {
    res.status(403).json({ codigo: 403, mensaje: 'Rol incorrecto' });
    return undefined;
  }
  return cooperativaId;
}

function isJsonParseError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as Record<string, unknown>).type === 'entity.parse.failed'
  );
}

function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (isJsonParseError(error)) {
    res.status(400).json({ codigo: 400, mensaje: 'JSON inválido' });
    return;
  }
  res.status(500).json({ codigo: 500, mensaje: 'Error interno' });
}

export function createApp(db: Db): express.Express {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  app.post('/auth/login', (req: Request, res: Response) => {
    const body: unknown = req.body;
    if (!isLoginBody(body)) {
      res.status(400).json({ codigo: 400, mensaje: 'Usuario y contraseña son obligatorios' });
      return;
    }

    const user = findUserByUsuario(db, body.usuario);
    if (user === undefined || !verifyPassword(body.password, user.password_hash)) {
      res.status(401).json({ codigo: 401, mensaje: 'Credenciales inválidas' });
      return;
    }

    const token = signToken({ id: user.id, rol: user.rol });
    res.status(200).json({ token, rol: user.rol });
  });

  app.get('/productos', authenticate, authorize('cooperativa'), (req: Request, res: Response) => {
    const cooperativaId = resolveCooperativaId(db, req, res);
    if (cooperativaId === undefined) {
      return;
    }
    res.status(200).json(listProductos(db, cooperativaId));
  });

  app.post('/productos', authenticate, authorize('cooperativa'), (req: Request, res: Response) => {
    const cooperativaId = resolveCooperativaId(db, req, res);
    if (cooperativaId === undefined) {
      return;
    }

    const body: unknown = req.body;
    if (!isProductoInput(body)) {
      res.status(400).json({ codigo: 400, mensaje: 'Datos inválidos' });
      return;
    }

    res.status(201).json(createProducto(db, cooperativaId, body));
  });

  app.put('/productos/:id', authenticate, authorize('cooperativa'), (req: Request, res: Response) => {
    const cooperativaId = resolveCooperativaId(db, req, res);
    if (cooperativaId === undefined) {
      return;
    }

    const id = parseId(req.params.id);
    if (id === undefined) {
      res.status(400).json({ codigo: 400, mensaje: 'Identificador inválido' });
      return;
    }

    const body: unknown = req.body;
    if (!isProductoInput(body)) {
      res.status(400).json({ codigo: 400, mensaje: 'Datos inválidos' });
      return;
    }

    const producto = updateProducto(db, cooperativaId, id, body);
    if (producto === undefined) {
      res.status(404).json({ codigo: 404, mensaje: 'Producto no encontrado' });
      return;
    }

    res.status(200).json(producto);
  });

  app.delete(
    '/productos/:id',
    authenticate,
    authorize('cooperativa'),
    (req: Request, res: Response) => {
      const cooperativaId = resolveCooperativaId(db, req, res);
      if (cooperativaId === undefined) {
        return;
      }

      const id = parseId(req.params.id);
      if (id === undefined) {
        res.status(400).json({ codigo: 400, mensaje: 'Identificador inválido' });
        return;
      }

      const resultado = deleteProducto(db, cooperativaId, id);
      if (resultado.tipo === 'no_encontrado') {
        res.status(404).json({ codigo: 404, mensaje: 'Producto no encontrado' });
        return;
      }
      if (resultado.tipo === 'tiene_pedidos') {
        res.status(409).json({ codigo: 409, mensaje: 'El producto tiene pedidos asociados' });
        return;
      }

      res.status(204).end();
    }
  );

  app.get('/cooperativas', authenticate, authorize('comprador'), (_req: Request, res: Response) => {
    res.status(200).json(listCooperativas(db));
  });

  app.get(
    '/cooperativas/:cooperativaId/productos',
    authenticate,
    authorize('comprador'),
    (req: Request, res: Response) => {
      const cooperativaId = parseId(req.params.cooperativaId);
      if (cooperativaId === undefined) {
        res.status(400).json({ codigo: 400, mensaje: 'Identificador inválido' });
        return;
      }

      if (!cooperativaExiste(db, cooperativaId)) {
        res.status(404).json({ codigo: 404, mensaje: 'Cooperativa no encontrada' });
        return;
      }

      res.status(200).json(listProductos(db, cooperativaId));
    }
  );

  app.post('/pedidos', authenticate, authorize('comprador'), (req: Request, res: Response) => {
    if (req.user === undefined) {
      res.status(401).json({ codigo: 401, mensaje: 'Token requerido' });
      return;
    }

    const body: unknown = req.body;
    if (!isPedidoInput(body)) {
      res.status(400).json({ codigo: 400, mensaje: 'Datos inválidos' });
      return;
    }

    const resultado = createPedido(db, req.user.id, body);
    if (resultado.tipo === 'no_encontrado') {
      res.status(404).json({ codigo: 404, mensaje: 'Cooperativa o producto no encontrado' });
      return;
    }
    if (resultado.tipo === 'sin_stock') {
      res.status(409).json({ codigo: 409, mensaje: 'Stock insuficiente' });
      return;
    }

    res.status(201).json(resultado.pedido);
  });

  app.get('/pedidos', authenticate, (req: Request, res: Response) => {
    if (req.user === undefined) {
      res.status(401).json({ codigo: 401, mensaje: 'Token requerido' });
      return;
    }

    let estado: PedidoEstado | null = null;
    const estadoQuery = req.query.estado;
    if (estadoQuery !== undefined) {
      if (typeof estadoQuery !== 'string' || !esPedidoEstado(estadoQuery)) {
        res.status(400).json({ codigo: 400, mensaje: 'Estado inválido' });
        return;
      }
      estado = estadoQuery;
    }

    const filtro = { estado };
    if (req.user.rol === 'cooperativa') {
      const cooperativaId = getCooperativaIdDeUsuario(db, req.user.id);
      if (cooperativaId === undefined) {
        res.status(403).json({ codigo: 403, mensaje: 'Rol incorrecto' });
        return;
      }
      res.status(200).json(listPedidosDeCooperativa(db, cooperativaId, filtro));
      return;
    }

    res.status(200).json(listPedidosDeComprador(db, req.user.id, filtro));
  });

  app.patch(
    '/pedidos/:id/estado',
    authenticate,
    authorize('cooperativa'),
    (req: Request, res: Response) => {
      const cooperativaId = resolveCooperativaId(db, req, res);
      if (cooperativaId === undefined) {
        return;
      }

      const id = parseId(req.params.id);
      if (id === undefined) {
        res.status(400).json({ codigo: 400, mensaje: 'Identificador inválido' });
        return;
      }

      const body: unknown = req.body;
      if (!isAvanceEstadoInput(body)) {
        res.status(400).json({ codigo: 400, mensaje: 'Estado inválido' });
        return;
      }

      const resultado = cambiarEstadoPedido(db, cooperativaId, id, body.estado);
      if (resultado.tipo === 'no_encontrado') {
        res.status(404).json({ codigo: 404, mensaje: 'Pedido no encontrado' });
        return;
      }
      if (resultado.tipo === 'transicion_invalida') {
        res.status(409).json({ codigo: 409, mensaje: 'Transición de estado no permitida' });
        return;
      }

      res.status(200).json(resultado.pedido);
    }
  );

  app.get('/ventas', authenticate, authorize('cooperativa'), (req: Request, res: Response) => {
    const cooperativaId = resolveCooperativaId(db, req, res);
    if (cooperativaId === undefined) {
      return;
    }

    res.status(200).json(getVentas(db, cooperativaId));
  });

  app.use(errorHandler);

  return app;
}
