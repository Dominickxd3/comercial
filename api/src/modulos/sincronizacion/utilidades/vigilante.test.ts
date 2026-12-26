import assert from 'node:assert/strict';
import test from 'node:test';

import { Vigilante } from './vigilante';

function armar() {
  const estado = { huella: 'a', pantallas: true, falla: false, copias: 0, avisos: 0, lecturas: 0 };
  const vigilante = new Vigilante({
    hayPantallas: () => estado.pantallas,
    huella: async () => { estado.lecturas += 1; return estado.huella; },
    copiar: async () => { if (estado.falla) throw new Error('sin ERP'); estado.copias += 1; },
    avisar: () => { estado.avisos += 1; },
  });
  return { estado, vigilante };
}

test('solo copia y avisa cuando algo cambió', async () => {
  const { estado, vigilante } = armar();
  assert.equal(await vigilante.revisar(), false);
  assert.equal(await vigilante.revisar(), false);
  estado.huella = 'b';
  assert.equal(await vigilante.revisar(), true);
  assert.equal(await vigilante.revisar(), false);
  assert.deepEqual([estado.copias, estado.avisos], [1, 1]);
});

test('sin pantallas abiertas no consulta el ERP, y al volver alguien se entera de lo que cambió', async () => {
  const { estado, vigilante } = armar();
  await vigilante.revisar();
  estado.pantallas = false;
  estado.huella = 'b';
  await vigilante.revisar();
  assert.equal(estado.lecturas, 1);
  estado.pantallas = true;
  assert.equal(await vigilante.revisar(), true);
});

test('si la copia falla no avisa y lo vuelve a intentar', async () => {
  const { estado, vigilante } = armar();
  await vigilante.revisar();
  Object.assign(estado, { huella: 'b', falla: true });
  await assert.rejects(vigilante.revisar());
  assert.equal(estado.avisos, 0);
  estado.falla = false;
  assert.equal(await vigilante.revisar(), true);
});
