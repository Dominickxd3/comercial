import assert from 'node:assert/strict';
import test from 'node:test';

import { parseVersion } from '../../../comun/validaciones/campos';
import { parseCartera } from '../../cartera/validaciones/cartera.validacion';
import { parseUsuarioNuevo } from './usuario.validacion';

test('usuario, cartera y versión', () => {
  assert.deepEqual(parseUsuarioNuevo({ cuenta: 'JPerez', rol: 'VENDEDOR', carteras: ['s72', 'S72'] }).carteras, ['S72']);
  assert.throws(() => parseUsuarioNuevo({ cuenta: "a' OR 1", rol: 'VENDEDOR', carteras: [] }), /usuario/);
  assert.throws(() => parseCartera({ filtro: 'x' }), /filtro/);
  assert.equal(parseCartera({ pagina: '2' }).pagina, 2);
  assert.equal(parseVersion({ version: '00000000000007d1' }).length, 8);
  assert.throws(() => parseVersion({}), /abrir/);
});
