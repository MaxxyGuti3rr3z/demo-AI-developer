import { hashPassword } from './auth.js';
import { createDatabase, runInTransaction } from './db.js';
import { loadEnv } from './env.js';

loadEnv();

interface SeedUser {
  usuario: string;
  password: string;
  rol: 'cooperativa' | 'comprador';
}

interface SeedProducto {
  nombre: string;
  precio: number;
  stock: number;
}

const SEED_COOPERATIVA = 'Manos de la Quebrada';
const SEED_USERS: SeedUser[] = [
  { usuario: 'cooperativa', password: 'cooperativa123', rol: 'cooperativa' },
  { usuario: 'comprador', password: 'comprador123', rol: 'comprador' },
];
const SEED_PRODUCTOS: SeedProducto[] = [
  { nombre: 'Mate de calabaza', precio: 2500, stock: 10 },
  { nombre: 'Cuenco de cerámica', precio: 4800.5, stock: 5 },
  { nombre: 'Manta tejida', precio: 12000, stock: 3 },
];

const db = createDatabase(process.env.DATABASE_PATH ?? 'data.sqlite');

const cooperativaId = runInTransaction(db, (): number => {
  const existing = db
    .prepare('SELECT id FROM cooperativas WHERE nombre = ?')
    .get(SEED_COOPERATIVA) as { id: number } | undefined;

  if (existing !== undefined) {
    return existing.id;
  }

  const result = db.prepare('INSERT INTO cooperativas (nombre) VALUES (?)').run(SEED_COOPERATIVA);
  return Number(result.lastInsertRowid);
});

const upsert = db.prepare(`
  INSERT INTO usuarios (usuario, password_hash, rol, cooperativa_id)
  VALUES (?, ?, ?, ?)
  ON CONFLICT(usuario) DO UPDATE SET
    password_hash = excluded.password_hash,
    rol = excluded.rol,
    cooperativa_id = excluded.cooperativa_id
`);

for (const user of SEED_USERS) {
  upsert.run(
    user.usuario,
    hashPassword(user.password),
    user.rol,
    user.rol === 'cooperativa' ? cooperativaId : null
  );
}

runInTransaction(db, () => {
  for (const producto of SEED_PRODUCTOS) {
    const existing = db
      .prepare('SELECT id FROM productos WHERE cooperativa_id = ? AND nombre = ?')
      .get(cooperativaId, producto.nombre);

    if (existing === undefined) {
      db.prepare(
        'INSERT INTO productos (cooperativa_id, nombre, precio, stock) VALUES (?, ?, ?, ?)'
      ).run(cooperativaId, producto.nombre, producto.precio, producto.stock);
    }
  }
});

db.close();

console.log('Datos de ejemplo cargados:');
console.log(`- Cooperativa "${SEED_COOPERATIVA}" (id ${cooperativaId})`);
for (const user of SEED_USERS) {
  console.log(`- Usuario "${user.usuario}" (rol ${user.rol}) con contraseña "${user.password}"`);
}
for (const producto of SEED_PRODUCTOS) {
  console.log(`- Producto "${producto.nombre}" (precio ${producto.precio}, stock ${producto.stock})`);
}
