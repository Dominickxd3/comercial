import assert from 'node:assert/strict';
import test from 'node:test';

import { situaciones } from './pendientes';

const completo = { observado: false, sinPunto: false, porConfirmar: false, sinFoto: false, sinContacto: false };

test('cada columna dice lo suyo y una observación manda sobre lo demás', () => {
  assert.deepEqual(situaciones(completo), { Ubicación: 'registrado', Fotos: 'registrado', Contacto: 'registrado' });
  assert.deepEqual(situaciones({ ...completo, porConfirmar: true, sinFoto: true }), { Ubicación: 'sinRegistrar', Fotos: 'sinRegistrar', Contacto: 'registrado' });
  assert.equal(situaciones({ ...completo, observado: true, sinPunto: true }).Ubicación, 'observado');
});
