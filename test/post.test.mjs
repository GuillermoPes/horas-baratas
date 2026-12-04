import test from 'node:test';
import assert from 'node:assert/strict';
import { mensaje } from '../src/post.mjs';

test('mensaje de Telegram: 24 líneas con barras, consejo con enlace a la web y sin Amazon', () => {
  const p = Array.from({ length: 24 }, (_, i) => 0.1 + i * 0.01);
  const m = mensaje('2026-12-05', p, 'https://x.test');
  assert.match(m, /sábado 5 de diciembre de 2026/);
  assert.match(m, /00h ▁ 0,10/);
  assert.match(m, /23h █ 0,33/);
  assert.match(m, /https:\/\/x\.test\/cuanto-cuesta\/[a-z-]+\//);
  assert.match(m, /https:\/\/x\.test\/manana\//);
  assert.doesNotMatch(m, /amazon/i);
  assert.ok(m.length < 4096);
});
test('mensaje con precios planos no divide por cero', () => {
  assert.match(mensaje('2026-12-05', Array(24).fill(0.2), 'https://x.test'), /00h ▁ 0,20/);
});
