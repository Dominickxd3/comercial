import assert from 'node:assert/strict';
import { test } from 'node:test';

import { equipoActual, obtenerPunto, prepararEquipo } from './ubicacion';

type Respuesta = { ms: number; precision?: number; code?: number };
/** Un equipo de mentira: cuánto tarda y qué responde cada tipo de lectura. */
function equipo(precisa: Respuesta, aproximada: Respuesta, edadMs = 120_000) {
  const antiguedades: (number | undefined)[] = [];
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {
    permissions: { query: async () => ({ state: 'granted' }) },
    geolocation: { getCurrentPosition: (bien: (p: unknown) => void, mal: (e: unknown) => void, { enableHighAccuracy, maximumAge }: PositionOptions) => {
      antiguedades.push(maximumAge);
      const { ms, precision, code } = enableHighAccuracy ? precisa : aproximada;
      setTimeout(() => (code ? mal({ code }) : bien({ coords: { latitude: -12, longitude: -77, accuracy: precision }, timestamp: Date.now() - edadMs })), ms);
    } },
  } });
  return antiguedades;
}
const ingresar = async () => { const inicio = Date.now(); return { punto: await obtenerPunto({ preguntar: true, esperaMs: 10_000, pronto: true }), ms: Date.now() - inicio }; };

test('sin GPS entra con el punto aproximado, sin agotar la espera del preciso', async () => {
  equipo({ ms: 3_000, code: 3 }, { ms: 20, precision: 900 });
  const { punto, ms } = await ingresar();
  assert.equal('accuracy' in punto && punto.accuracy, 900);
  assert.ok(ms < 1_500, `tardó ${ms} ms`);
});

test('si el preciso llega enseguida, se prefiere', async () => {
  equipo({ ms: 100, precision: 8 }, { ms: 10, precision: 900 });
  const { punto } = await ingresar();
  assert.equal('accuracy' in punto && punto.accuracy, 8);
});

test('si una lectura falla se usa la otra, y si fallan las dos se dice por qué', async () => {
  equipo({ ms: 10, code: 2 }, { ms: 50, precision: 900 });
  assert.ok('accuracy' in (await ingresar()).punto);
  equipo({ ms: 50, precision: 8 }, { ms: 10, code: 2 });
  assert.ok('accuracy' in (await ingresar()).punto);
  equipo({ ms: 10, code: 3 }, { ms: 20, code: 3 });
  assert.deepEqual((await ingresar()).punto, { motivo: 'TIEMPO' });
});

test('al guardar tampoco se agota la espera, y no se acepta un lugar de hace más de un minuto', async () => {
  const antiguedades = equipo({ ms: 3_000, code: 3 }, { ms: 20, precision: 900 });
  const inicio = Date.now();
  const punto = await equipoActual();
  assert.equal('accuracy' in punto && punto.accuracy, 900);
  assert.ok(Date.now() - inicio < 1_500);
  assert.ok(antiguedades.every((ms) => ms !== undefined && ms <= 60_000));
});

test('lo leído mientras se llena el formulario evita la espera al guardar, salvo que ya tenga más de un minuto', async () => {
  const lento = { ms: 400, precision: 160 };
  equipo(lento, lento, 61_000);
  await prepararEquipo();
  let inicio = Date.now();
  await equipoActual();
  assert.ok(Date.now() - inicio >= 350, 'no debe usar una lectura vencida');
  equipo(lento, lento, 0);
  await prepararEquipo();
  inicio = Date.now();
  const punto = await equipoActual();
  assert.equal('accuracy' in punto && punto.accuracy, 160);
  assert.ok(Date.now() - inicio < 100);
});
