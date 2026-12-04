// Lógica de precios: fechas Madrid, parseo REData, estadísticas y ventanas.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

export const DATA = 'data';
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export const hoyMadrid = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(now);
export const addDias = (f, n) => new Date(Date.parse(f + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const fechaLarga = (f) => `${DIAS[new Date(f + 'T12:00:00Z').getUTCDay()]} ${+f.slice(8)} de ${MESES[+f.slice(5, 7) - 1]} de ${f.slice(0, 4)}`;
export const mesNombre = (m) => `${MESES[+m.slice(5, 7) - 1]} de ${m.slice(0, 4)}`;
export const kwh = (n, d = 3) => n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
export const eur = (n) => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
export const hh = (h) => String(h).padStart(2, '0');

// REData -> { 'YYYY-MM-DD': [eurKwh...] }. Agrupa por la fecha local del datetime; así los días de cambio de hora salen con 23 o 25 valores.
// ponytail: h es la posición en el día (0..n-1); en cambios de hora la etiqueta se desplaza 1 h tras las 02:00.
export function parseRee(json) {
  const serie = json.included?.find((i) => i.type === 'PVPC')?.attributes.values ?? [];
  const dias = {};
  for (const v of serie) (dias[v.datetime.slice(0, 10)] ||= []).push(Math.round(v.value * 100) / 1e5);
  return dias;
}

export function resumen(p) {
  const min = Math.min(...p), max = Math.max(...p);
  return { min, max, minH: p.indexOf(min), maxH: p.indexOf(max), avg: p.reduce((a, b) => a + b, 0) / p.length };
}

// Ventana contigua de n horas más barata: { h, avg }.
export function mejorVentana(p, n) {
  let best = null;
  for (let i = 0; i + n <= p.length; i++) {
    const avg = p.slice(i, i + n).reduce((a, b) => a + b, 0) / n;
    if (!best || avg < best.avg - 1e-12) best = { h: i, avg };
  }
  return best;
}

export const leerDia = (f) => (existsSync(`${DATA}/${f}.json`) ? JSON.parse(readFileSync(`${DATA}/${f}.json`, 'utf8')) : null);
export const precios = (d) => d?.horas.map((x) => x.eurKwh);
export const guardarDia = (f, p) => { mkdirSync(DATA, { recursive: true }); writeFileSync(`${DATA}/${f}.json`, JSON.stringify({ fecha: f, horas: p.map((eurKwh, h) => ({ h, eurKwh })) })); };
export const fechas = () => readdirSync(DATA).filter((n) => /^\d{4}-\d\d-\d\d\.json$/.test(n)).map((n) => n.slice(0, 10)).sort();
export const leerEstado = () => (existsSync(`${DATA}/state.json`) ? JSON.parse(readFileSync(`${DATA}/state.json`, 'utf8')) : {});
export const guardarEstado = (s) => writeFileSync(`${DATA}/state.json`, JSON.stringify(s));
