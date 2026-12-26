import assert from 'node:assert/strict';
import test from 'node:test';

import { cookieSesion, firmarSesion, leerSesion } from './cookie-sesion';

const ID = '2f1c0c1e-0f5a-4b7e-9a53-0d2f6a1b7c11';

test('la sesión se lee solo con su firma y antes de vencer', () => {
  const cookie = `otra=1; ${cookieSesion(firmarSesion(ID, 2_000, 'a'), 60, true).split(';')[0]}`;
  assert.equal(leerSesion(cookie, 'a', 1_000), ID);
  assert.equal(leerSesion(cookie, 'b', 1_000), null);
  assert.equal(leerSesion(cookie, 'a', 2_000), null);
  assert.equal(leerSesion(cookie, '', 1_000), null);
  assert.equal(leerSesion(undefined, 'a'), null);
});

test('un JWT alterado o con otro algoritmo no entra', () => {
  const [, cuerpo, firma] = firmarSesion(ID, 2_000, 'a', 0).split('.');
  assert.deepEqual(JSON.parse(Buffer.from(cuerpo!, 'base64url').toString()), { iss: 'gp-comercial', sid: ID, iat: 0, exp: 2 });
  const parte = (dato: object) => Buffer.from(JSON.stringify(dato)).toString('base64url');
  const cookie = (token: string) => `gp_comercial_sesion=${token}`;
  assert.equal(leerSesion(cookie(`${parte({ alg: 'none', typ: 'JWT' })}.${cuerpo}.${firma}`), 'a', 1_000), null);
  assert.equal(leerSesion(cookie(`${parte({ alg: 'HS256', typ: 'JWT' })}.${parte({ iss: 'gp-comercial', sid: ID, exp: 9_000 })}.${firma}`), 'a', 1_000), null);
  assert.equal(leerSesion(cookie(`${parte({ alg: 'HS256', typ: 'JWT' })}.${cuerpo}.${firma}`), 'a', 1_000), ID);
});

test('la página no puede leer la cookie y en producción solo viaja por HTTPS', () => {
  assert.match(cookieSesion('x', 1, true), /HttpOnly; SameSite=Strict; Secure$/);
});
