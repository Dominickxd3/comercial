import assert from 'node:assert/strict';
import test from 'node:test';

import { motivoDelRechazo } from './rechazo-google';

test('cada rechazo de Google dice qué hacer', () => {
  const de = (estado: number, reason: string) => motivoDelRechazo(estado, JSON.stringify({ error: { details: [{ reason }] } }), 'https://portal.test');
  assert.match(de(400, 'API_KEY_INVALID'), /no reconoce/);
  assert.match(de(403, 'API_KEY_HTTP_REFERRER_BLOCKED'), /https:\/\/portal\.test/);
  assert.match(de(403, 'SERVICE_DISABLED'), /Places API/);
  assert.match(de(429, ''), /agotó/);
  assert.match(de(500, ''), /no aceptó/);
});
