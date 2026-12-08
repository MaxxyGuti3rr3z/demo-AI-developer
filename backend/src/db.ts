import { DatabaseSync } from 'node:sqlite';

export type Db = DatabaseSync;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS cooperativas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN ('cooperativa', 'comprador')),
  cooperativa_id INTEGER,
  FOREIGN KEY (cooperativa_id) REFERENCES cooperativas (id)
);

CREATE TABLE IF NOT EXISTS productos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cooperativa_id INTEGER NOT NULL,
  nombre TEXT NOT NULL,
  precio REAL NOT NULL CHECK (precio >= 0),
  stock INTEGER NOT NULL CHECK (stock >= 0),
  FOREIGN KEY (cooperativa_id) REFERENCES cooperativas (id)
);

CREATE TABLE IF NOT EXISTS pedidos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  comprador_id INTEGER NOT NULL,
  cooperativa_id INTEGER NOT NULL,
  estado TEXT NOT NULL DEFAULT 'recibido' CHECK (estado IN ('recibido', 'preparado', 'entregado')),
  creado_en TEXT NOT NULL,
  preparado_en TEXT,
  entregado_en TEXT,
  FOREIGN KEY (comprador_id) REFERENCES usuarios (id),
  FOREIGN KEY (cooperativa_id) REFERENCES cooperativas (id)
);

CREATE TABLE IF NOT EXISTS pedido_items (
  pedido_id INTEGER NOT NULL,
  producto_id INTEGER NOT NULL,
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),
  precio_unitario REAL NOT NULL CHECK (precio_unitario >= 0),
  PRIMARY KEY (pedido_id, producto_id),
  FOREIGN KEY (pedido_id) REFERENCES pedidos (id),
  FOREIGN KEY (producto_id) REFERENCES productos (id)
);
`;

function aplicarMigraciones(db: Db): void {
  const columnas = db
    .prepare('SELECT name FROM pragma_table_info(?)')
    .all('pedidos') as unknown as Array<{ name: string }>;
  const nombres = new Set(columnas.map((columna) => columna.name));
  if (!nombres.has('preparado_en')) {
    db.exec('ALTER TABLE pedidos ADD COLUMN preparado_en TEXT');
  }
  if (!nombres.has('entregado_en')) {
    db.exec('ALTER TABLE pedidos ADD COLUMN entregado_en TEXT');
  }
}

export function createDatabase(path = ':memory:'): Db {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(SCHEMA);
  aplicarMigraciones(db);
  return db;
}

export function runInTransaction<T>(db: Db, fn: () => T): T {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error: unknown) {
    db.exec('ROLLBACK');
    throw error;
  }
}
