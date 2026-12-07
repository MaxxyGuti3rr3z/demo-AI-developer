import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from './app.js';
import { createDatabase } from './db.js';

describe('GET /health', () => {
  it('responds with 200 and an ok status', async () => {
    const db = createDatabase();
    const app = createApp(db);
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });

    db.close();
  });
});
