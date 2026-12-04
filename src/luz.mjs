// Lógica de precios: fechas Madrid, parseo OMIE (marginalpdbc), medias horarias, periodos PVPC 2.0TD y ventanas.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

export const DATA = 'data';
export const TZ = 'Europe/Madrid';
export const FUENTE = 'OMIE, mercado diario, precio marginal zona España (marginalpdbc)';
// El sufijo es la versión del fichero: normalmente .1, pero algunos días OMIE solo publica .2, .3...
export const OMIE_URL = (f, v = 1) => `https://www.omie.es/es/file-download?parents=marginalpdbc&filename=marginalpdbc_${f.replaceAll('-', '')}.${v}`;
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export const hoyMadrid = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(now);
export const addDias = (f, n) => new Date(Date.parse(f + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const fechaLarga = (f) => `${DIAS[new Date(f + 'T12:00:00Z').getUTCDay()]} ${+f.slice(8)} de ${MESES[+f.slice(5, 7) - 1]} de ${f.slice(0, 4)}`;
export const mesNombre = (m) => `${MESES[+m.slice(5, 7) - 1]} de ${m.slice(0, 4)}`;
const nf = (d) => new Intl.NumberFormat('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false });
const nf3 = nf(3), nf2 = nf(2);
// Mismos formatos en web y Telegram: €/kWh con 3 decimales, €/MWh con 2.
export const kwh = (n) => nf3.format(n);
export const mwh = (n) => nf2.format(n);
export const eur = (n) => nf2.format(n) + ' €';
export const hh = (h) => String(h).padStart(2, '0');
const horaFmt = new Intl.DateTimeFormat('es-ES', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const horaLocal = (ms) => horaFmt.format(ms);

// Epoch ms de las 00:00 de Madrid de la fecha f (UTC+1 o UTC+2).
export function inicioDia(f) {
  const [y, m, d] = f.split('-').map(Number);
  for (const h of [22, 23]) { const ms = Date.UTC(y, m - 1, d - 1, h); if (hoyMadrid(new Date(ms)) === f && horaLocal(ms) === '00:00') return ms; }
  throw new Error(`inicioDia: fecha inválida ${f}`);
}
export const horasDelDia = (f) => (inicioDia(addDias(f, 1)) - inicioDia(f)) / 36e5; // 23, 24 o 25
export const minutosPeriodo = (f) => (f >= '2025-10-01' ? 15 : 60); // desde el 1-10-2025 el mercado diario es cuartohorario

// Fichero marginalpdbc -> €/MWh de España por periodo. Cols: año;mes;día;periodo;Portugal;España.
export function parseOmie(txt, f) {
  const lineas = txt.split(/\r?\n/);
  if (!/^MARGINALPDBC/.test(lineas[0])) throw new Error('OMIE: no es un fichero marginalpdbc');
  const [y, m, d] = f.split('-');
  const v = [];
  for (const l of lineas.slice(1)) {
    const c = l.split(';');
    if (c.length < 6) continue; // línea final "*"
    if (c[0] !== y || c[1] !== m || c[2] !== d || +c[3] !== v.length + 1) throw new Error(`OMIE ${f}: fila inesperada "${l}"`);
    const x = Number(c[5]);
    if (c[5] === '' || !Number.isFinite(x)) throw new Error(`OMIE ${f}: precio no válido en periodo ${c[3]}`);
    v.push(x);
  }
  const esperados = horasDelDia(f) * (60 / minutosPeriodo(f));
  if (v.length !== esperados) throw new Error(`OMIE ${f}: ${v.length} periodos, se esperaban ${esperados}`);
  return v;
}

// Medias horarias (cálculo propio) sobre horas transcurridas desde las 00:00 de Madrid; la etiqueta sale del timestamp, no del índice.
export function horasDe(dia) {
  const k = 60 / dia.minutos, out = [];
  for (let i = 0; i < dia.eurMWh.length / k; i++) {
    const ms = dia.inicio + i * 36e5, lab = horaLocal(ms).slice(0, 2);
    out.push({ ms, lab, dup: out.length > 0 && out.at(-1).lab === lab, mwh: dia.eurMWh.slice(i * k, (i + 1) * k).reduce((a, b) => a + b, 0) / k });
  }
  return out;
}
export const etq = (h) => `${h.lab}:00${h.dup ? ' (2.ª)' : ''}`;
export const rangoHora = (h, n = 1) => `${horaLocal(h.ms)}–${horaLocal(h.ms + n * 36e5)}`;

// Periodos tarifarios 2.0TD: P1 punta, P2 llano, P3 valle (fines de semana y festivos nacionales: P3).
function pascua(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return `${y}-${hh(mes)}-${hh(dia)}`;
}
// ponytail: solo festivos nacionales de fecha fija + Viernes Santo (los que fija la CNMC); sin festivos autonómicos, que no cuentan.
export const esFestivo = (f) => ['01-01', '01-06', '05-01', '08-15', '10-12', '11-01', '12-06', '12-08', '12-25'].includes(f.slice(5)) || f === addDias(pascua(+f.slice(0, 4)), -2);
export function periodoTarifario(f, h) {
  const dow = new Date(f + 'T12:00:00Z').getUTCDay();
  if (dow === 0 || dow === 6 || esFestivo(f) || h < 8) return 'P3';
  return (h >= 10 && h < 14) || (h >= 18 && h < 22) ? 'P1' : 'P2';
}
const partes = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, hourCycle: 'h23', hour: '2-digit' });
export const periodoMs = (ms) => periodoTarifario(hoyMadrid(new Date(ms)), +partes.format(ms));
export const PERIODO_NOMBRE = { P1: 'Punta', P2: 'Llano', P3: 'Valle' };

export function resumen(p) {
  const min = Math.min(...p), max = Math.max(...p);
  return { min, max, minH: p.indexOf(min), maxH: p.indexOf(max), avg: p.reduce((a, b) => a + b, 0) / p.length };
}
// Ventanas contiguas de n horas: la mejor, la media de todas y la diferencia (ahorro por kWh frente a elegir una hora cualquiera).
export function ventana(p, n) {
  if (p.length < n) return null;
  const avgs = [];
  for (let i = 0; i + n <= p.length; i++) avgs.push(p.slice(i, i + n).reduce((a, b) => a + b, 0) / n);
  const avg = Math.min(...avgs), media = avgs.reduce((a, b) => a + b, 0) / avgs.length;
  return { h: avgs.indexOf(avg), avg, media, ahorro: media - avg, peor: Math.max(...avgs) };
}

export const leerDia = (f) => (existsSync(`${DATA}/${f}.json`) ? JSON.parse(readFileSync(`${DATA}/${f}.json`, 'utf8')) : null);
export const guardarDia = (f, eurMWh, url = OMIE_URL(f), descargado = new Date().toISOString()) => {
  mkdirSync(DATA, { recursive: true });
  writeFileSync(`${DATA}/${f}.json`, JSON.stringify({ fecha: f, fuente: FUENTE, url: OMIE_URL(f), descargado, unidad: '€/MWh por periodo, sin alterar', inicio: inicioDia(f), minutos: minutosPeriodo(f), eurMWh }));
};
export const fechas = () => readdirSync(DATA).filter((n) => /^\d{4}-\d\d-\d\d\.json$/.test(n)).map((n) => n.slice(0, 10)).sort();
export const leerEstado = () => (existsSync(`${DATA}/state.json`) ? JSON.parse(readFileSync(`${DATA}/state.json`, 'utf8')) : {});
export const guardarEstado = (s) => writeFileSync(`${DATA}/state.json`, JSON.stringify(s));
