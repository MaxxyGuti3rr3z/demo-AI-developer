import { hashPassword } from './auth.js';
import { createDatabase, runInTransaction } from './db.js';
import { loadEnv } from './env.js';

loadEnv();

interface SeedUser {
  usuario: string;
  password: string;
  rol: 'cooperativa' | 'comprador';
}

const SEED_COOPERATIVA = 'Manos de la Quebrada';
const SEED_USERS: SeedUser[] = [
  { usuario: 'cooperativa', password: 'cooperativa123', rol: 'cooperativa' },
  { usuario: 'comprador', password: 'comprador123', rol: 'comprador' },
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

db.close();

console.log('Datos de ejemplo cargados:');
console.log(`- Cooperativa "${SEED_COOPERATIVA}" (id ${cooperativaId})`);
for (const user of SEED_USERS) {
  console.log(`- Usuario "${user.usuario}" (rol ${user.rol}) con contraseña "${user.password}"`);
}
