import { existsSync } from 'node:fs';

export function loadEnv(path = '.env'): void {
  if (existsSync(path)) {
    process.loadEnvFile(path);
  }
}
