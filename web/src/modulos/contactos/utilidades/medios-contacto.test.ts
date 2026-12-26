import assert from 'node:assert/strict';
import test from 'node:test';

import { mediosDe } from './medios-contacto';

test('muestra el celular separado y abre WhatsApp con el 51', () => {
  const [telefono, whatsapp, correo] = mediosDe({ telefono: '999888777', whatsapp: '51999888777', correo: 'ana@demo.com' });
  assert.deepEqual([telefono!.texto, telefono!.href], ['999 888 777', 'tel:999888777']);
  assert.equal(whatsapp!.href, 'https://wa.me/51999888777');
  assert.equal(mediosDe({ telefono: null, whatsapp: '999888777', correo: null })[0]!.href, 'https://wa.me/51999888777');
  assert.equal(correo!.href, 'mailto:ana@demo.com');
});
