import assert from 'node:assert/strict';
import test from 'node:test';

import { iconoDe } from './icono';

test('el ícono dice qué pasó, y en los cambios de un cliente, sobre qué', () => {
  assert.equal(iconoDe({ accion: 'OBSERVAR', titulo: 'Piden corregir un registro' }), 'pi-comment');
  assert.equal(iconoDe({ accion: 'CREAR', titulo: 'Ubicación registrada' }), 'pi-map-marker');
  assert.equal(iconoDe({ accion: 'RETIRAR', titulo: 'Contacto retirado' }), 'pi-phone');
  assert.equal(iconoDe({ accion: 'OTRA', titulo: 'Cambio de acceso' }), 'pi-bell');
});
