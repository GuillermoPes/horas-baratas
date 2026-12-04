import test from 'node:test';
import assert from 'node:assert/strict';
import { parseOmie, horasDe, inicioDia, horaLocal, resumen, ventana, addDias, hoyMadrid, fechaLarga, periodoTarifario, horasDelDia, etq } from '../src/luz.mjs';
import { estimar, valores } from '../src/pvpc.mjs';
import { APARATOS, kwhUso } from '../src/aparatos.mjs';

// Genera un marginalpdbc sintético de n periodos para el día f (España = 100 + periodo).
const omie = (f, n) => `MARGINALPDBC;\n${Array.from({ length: n }, (_, i) => `${f.slice(0, 4)};${f.slice(5, 7)};${f.slice(8)};${i + 1};9.9;${100 + i};`).join('\r\n')}\r\n*\r\n`;

test('parseOmie: 96 periodos (normal), 92 y 100 (cambio de hora), 24 (antes de oct-2025)', () => {
  assert.equal(parseOmie(omie('2026-12-05', 96), '2026-12-05').length, 96);
  assert.equal(parseOmie(omie('2026-03-29', 92), '2026-03-29').length, 92);
  assert.equal(parseOmie(omie('2026-10-25', 100), '2026-10-25').length, 100);
  assert.equal(parseOmie(omie('2025-09-30', 24), '2025-09-30').length, 24);
  assert.deepEqual(parseOmie(omie('2025-09-30', 24), '2025-09-30').slice(0, 2), [100, 101]); // columna España (la 6.ª)
});
test('parseOmie rechaza recuentos y ficheros inválidos', () => {
  assert.throws(() => parseOmie(omie('2026-12-05', 95), '2026-12-05'), /95 periodos/);
  assert.throws(() => parseOmie(omie('2026-12-05', 92), '2026-12-05'), /92 periodos/);
  assert.throws(() => parseOmie('<html>', '2026-12-05'), /marginalpdbc/);
  assert.throws(() => parseOmie(omie('2026-12-05', 96).replace('100;', ';'), '2026-12-05'), /no válido/);
});
test('horas de cambio de hora y etiquetas desde el timestamp', () => {
  assert.equal([horasDelDia('2026-03-29'), horasDelDia('2026-10-25'), horasDelDia('2026-12-05')].join(), '23,25,24');
  const h = horasDe({ inicio: inicioDia('2026-10-25'), minutos: 15, eurMWh: Array.from({ length: 100 }, (_, i) => i) });
  assert.equal(h.length, 25);
  assert.deepEqual(h.slice(1, 5).map(etq), ['01:00', '02:00', '02:00 (2.ª)', '03:00']);
  assert.equal(h[0].mwh, 1.5); // media de 0,1,2,3
  const p = horasDe({ inicio: inicioDia('2026-03-29'), minutos: 15, eurMWh: Array(92).fill(1) });
  assert.deepEqual(p.slice(1, 4).map((x) => x.lab), ['01', '03', '04']); // la 02:00 no existe
  assert.equal(horaLocal(inicioDia('2026-12-05')), '00:00');
});
test('periodos 2.0TD: laborable, fin de semana y festivo', () => {
  const lab = '2026-12-04'; // viernes
  assert.deepEqual([0, 7, 8, 9, 10, 13, 14, 17, 18, 21, 22, 23].map((h) => periodoTarifario(lab, h)), ['P3', 'P3', 'P2', 'P2', 'P1', 'P1', 'P2', 'P2', 'P1', 'P1', 'P2', 'P2']);
  assert.equal(periodoTarifario('2026-12-05', 11), 'P3'); // sábado
  assert.equal(periodoTarifario('2026-12-06', 19), 'P3'); // domingo
  assert.equal(periodoTarifario('2026-12-08', 11), 'P3'); // festivo (martes)
  assert.equal(periodoTarifario('2026-04-03', 11), 'P3'); // Viernes Santo
  assert.equal(periodoTarifario('2026-04-02', 11), 'P1'); // jueves normal
});
test('estimación PVPC 2026 y año sin valores', () => {
  assert.ok(Math.abs(estimar('2026-12-04', 100, 'P1') - (0.45 * 0.1 + 0.033261 + 0.064292)) < 1e-12);
  assert.equal(estimar('2025-12-04', 100, 'P1'), null);
  assert.equal(valores('2027-01-01'), null);
});
test('resumen y ventana: ahorro frente a la media de ventanas', () => {
  const p = [5, 4, 1, 1, 9, 2, 8];
  assert.deepEqual(resumen(p), { min: 1, max: 9, minH: 2, maxH: 4, avg: 30 / 7 });
  const w = ventana(p, 2); // medias: 4.5 2.5 1 5 5.5 5
  assert.equal(w.h, 2); assert.equal(w.avg, 1); assert.equal(w.peor, 5.5);
  assert.ok(Math.abs(w.media - 23.5 / 6) < 1e-12);
  assert.ok(Math.abs(w.ahorro - (23.5 / 6 - 1)) < 1e-12); // no es máximo - mínimo
  assert.equal(ventana([1, 2], 3), null);
});
test('fechas Madrid', () => {
  assert.equal(addDias('2026-12-31', 1), '2027-01-01');
  assert.equal(fechaLarga('2026-12-05'), 'sábado 5 de diciembre de 2026');
  assert.equal(hoyMadrid(new Date('2026-12-04T23:30:00Z')), '2026-12-05');
});
test('aparatos: sin nevera ni router y tabla coherente', () => {
  assert.equal(new Set(APARATOS.map((a) => a.slug)).size, APARATOS.length);
  assert.ok(!APARATOS.some((a) => ['frigorifico', 'router'].includes(a.slug)));
  assert.ok(Math.abs(kwhUso(APARATOS.find((a) => a.slug === 'coche-electrico')) - 18) < 0.1);
});
