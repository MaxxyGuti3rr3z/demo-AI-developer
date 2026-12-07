import { createApp } from './app.js';
import { getJwtSecret } from './auth.js';
import { createDatabase } from './db.js';
import { loadEnv } from './env.js';

loadEnv();
getJwtSecret();

const db = createDatabase(process.env.DATABASE_PATH ?? 'data.sqlite');
const app = createApp(db);
const port = Number(process.env.PORT ?? '3000');

app.listen(port, () => {
  console.log(`Servidor escuchando en el puerto ${port}`);
});
