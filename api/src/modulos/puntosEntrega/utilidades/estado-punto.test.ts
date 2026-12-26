import assert from 'node:assert/strict';
import test from 'node:test';

import { estadoAlGuardar, faltaParaConfirmar } from './estado-punto';

test('un punto se confirma solo con marcador y foto', () => {
  assert.match(faltaParaConfirmar(false, 2) ?? '', /mapa/);
  assert.match(faltaParaConfirmar(true, 0) ?? '', /foto/);
  assert.equal(faltaParaConfirmar(true, 1), null);
  assert.equal(estadoAlGuardar(true, 0), 'BORRADOR');
  assert.equal(estadoAlGuardar(true, 1), 'CONFIRMADO');
});
