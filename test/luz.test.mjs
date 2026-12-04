import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRee, resumen, mejorVentana, addDias, hoyMadrid, fechaLarga } from '../src/luz.mjs';
import { APARATOS, kwhUso } from '../src/aparatos.mjs';

const v = (datetime, value) => ({ datetime, value });
test('parseRee agrupa por día local y pasa €/MWh a €/kWh', () => {
  const r = parseRee({ included: [{ type: 'PVPC', attributes: { values: [v('2026-12-04T00:00:00.000+01:00', 237.5), v('2026-12-04T01:00:00.000+01:00', 100), v('2026-12-05T00:00:00.000+01:00', 50)] } }] });
  assert.deepEqual(r, { '2026-12-04': [0.2375, 0.1], '2026-12-05': [0.05] });
});
test('días de cambio de hora conservan 23 o 25 valores', () => {
  const vals = Array.from({ length: 25 }, (_, i) => v(`2026-10-25T${String(i).padStart(2, '0')}:00:00.000+0${i < 3 ? 2 : 1}:00`.replace('T24', 'T23'), 100));
  assert.equal(parseRee({ included: [{ type: 'PVPC', attributes: { values: vals } }] })['2026-10-25'].length, 25);
});
test('resumen y mejorVentana', () => {
  const p = [5, 4, 1, 1, 9, 2, 8];
  assert.deepEqual(resumen(p), { min: 1, max: 9, minH: 2, maxH: 4, avg: 30 / 7 });
  assert.deepEqual(mejorVentana(p, 2), { h: 2, avg: 1 });
  assert.equal(mejorVentana([1, 2], 3), null);
});
test('fechas', () => {
  assert.equal(addDias('2026-12-31', 1), '2027-01-01');
  assert.equal(fechaLarga('2026-12-05'), 'sábado 5 de diciembre de 2026');
  assert.equal(hoyMadrid(new Date('2026-12-04T23:30:00Z')), '2026-12-05');
});
test('aparatos: coherencia de la tabla', () => {
  assert.equal(new Set(APARATOS.map((a) => a.slug)).size, APARATOS.length);
  assert.ok(APARATOS.length >= 25);
  assert.ok(Math.abs(kwhUso(APARATOS.find((a) => a.slug === 'coche-electrico')) - 18) < 0.1);
  assert.ok(Math.abs(kwhUso(APARATOS.find((a) => a.slug === 'patinete-electrico')) - 0.5) < 0.01);
});
