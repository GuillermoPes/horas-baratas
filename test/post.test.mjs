import test from 'node:test';
import assert from 'node:assert/strict';
import { mensaje, siguiente, enviar } from '../src/post.mjs';
import { horasDe, inicioDia } from '../src/luz.mjs';
import { titulo } from '../src/site/templates.mjs';
import { contexto } from '../src/build.mjs';

const modelo = (f, n = 24) => {
  const horas = horasDe({ inicio: inicioDia(f), minutos: 60, eurMWh: Array.from({ length: n }, (_, i) => 100 + i * 10) }).map((h) => ({ ...h, per: 'P2', est: null }));
  return { f, horas, est: false, p: horas.map((h) => h.mwh / 1000) };
};
test('mensaje de Telegram: mismos decimales que la web, fuente OMIE, sin Amazon', () => {
  const m = mensaje('2026-12-05', modelo('2026-12-05'), 'https://x.test', '2026-12-04');
  assert.match(m, /mañana, sábado 5 de diciembre de 2026/);
  assert.match(m, /00h ▁ 0,100/);
  assert.match(m, /23h █ 0,330/);
  assert.match(m, /https:\/\/x\.test\/cuanto-cuesta\/[a-z-]+\//);
  assert.match(m, /OMIE/);
  assert.doesNotMatch(m, /amazon|REData/i);
  assert.ok(m.length < 4096);
});
test('mensaje con precios planos y con 25 horas', () => {
  const plano = modelo('2026-12-05'); plano.p = Array(24).fill(0.2);
  assert.match(mensaje('2026-12-05', plano, 'https://x.test'), /00h ▁ 0,200/);
  assert.equal(mensaje('2026-10-25', modelo('2026-10-25', 25), 'https://x.test').match(/(^|<pre>)\d\dh /gm).length, 25);
});
test('post idempotente: siguiente día no publicado, nunca duplica ni retrocede', () => {
  const disp = ['2026-12-04', '2026-12-05', '2026-12-06'];
  assert.equal(siguiente({ lastPosted: '2026-12-04' }, '2026-12-04', disp), '2026-12-05');
  assert.equal(siguiente({ lastPosted: '2026-12-05' }, '2026-12-04', disp), '2026-12-06');
  assert.equal(siguiente({ lastPosted: '2026-12-06' }, '2026-12-04', disp), null);
  assert.equal(siguiente({ lastPosted: '2026-12-05' }, '2026-12-04', ['2026-12-04', '2026-12-05']), null); // ya publicado
  // cron retrasado pasada la medianoche: hoy ya es el 5 y el 5 aún no se publicó
  assert.equal(siguiente({ lastPosted: '2026-12-04' }, '2026-12-05', disp), '2026-12-05');
  assert.equal(siguiente({ lastPosted: '2026-12-05' }, '2026-12-05', disp), '2026-12-06');
  assert.equal(siguiente({}, '2026-12-04', ['2026-12-05']), null);
});
test('sendMessage reintenta 3 veces y respeta retry_after de los 429', async () => {
  const esperas = []; let n = 0;
  const f = async () => (++n < 3 ? new Response(JSON.stringify({ parameters: { retry_after: 7 } }), { status: 429 }) : new Response('{}', { status: 200 }));
  assert.equal(await enviar('T', 'C', 'hola', { f, espera: async (ms) => esperas.push(ms) }), true);
  assert.equal(n, 3); assert.deepEqual(esperas, [7500, 7500]);
  n = -10;
  await assert.rejects(enviar('T', 'C', 'x', { f, espera: async () => {} }), /429/);
  assert.equal(n, -7); // 3 intentos
});
test('títulos <= 60 y monetización exige datos del titular', () => {
  assert.ok(titulo('Precio de la luz el 5 de septiembre de 2026').length <= 60);
  assert.throws(() => titulo('x'.repeat(61)), /60/);
  assert.throws(() => contexto({ AMAZON_TAG: 'a-21' }, '2026-12-04', ''), /LSSI/);
  assert.throws(() => contexto({ ADSENSE_CLIENT: 'ca-pub-1', OWNER_NAME: 'x' }, '2026-12-04', ''), /LSSI/);
  assert.equal(contexto({}, '2026-12-04', '').tag, '');
  assert.ok(contexto({ AMAZON_TAG: 'a-21', OWNER_NAME: 'N', OWNER_NIF: 'X', OWNER_EMAIL: 'e@x' }, '2026-12-04', '').owner);
});
