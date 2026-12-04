// OMIE marginalpdbc -> data/AAAA-MM-DD.json. Uso: node src/fetch.mjs [desde AAAA-MM-DD]. Sin argumento: últimos 3 días + mañana.
import { parseOmie, guardarDia, fechas, hoyMadrid, addDias, OMIE_URL } from './luz.mjs';

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
// Prueba las versiones .1 a .4 (404 = no existe) y devuelve { txt, url } o null; red/5xx: 3 reintentos con timeout de 20 s.
export async function descargar(f, { f: fetcher = fetch, espera = 2000, pausa = 1000 } = {}) {
  for (let v = 1; v <= 4; v++) {
    const url = OMIE_URL(f, v);
    let err;
    for (let i = 0; i < 3; i++) {
      try {
        const r = await fetcher(url, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'horas-baratas (datos abiertos OMIE)' } });
        if (r.status === 404) { err = null; break; }
        if (r.ok) { const txt = await r.text(); if (/^MARGINALPDBC/.test(txt)) return { txt, url }; err = new Error('respuesta no es marginalpdbc'); } else err = new Error(`HTTP ${r.status}`);
      } catch (e) { err = e; }
      await dormir(espera * (i + 1));
    }
    if (err) throw new Error(`fetch ${f}: ${err.message}`);
    await dormir(pausa); // como mucho 1 petición/s
  }
  return null;
}

export async function main(desde = process.argv[2]) {
  const hoy = hoyMadrid(), manana = addDias(hoy, 1), tenidas = new Set(fechas());
  let guardados = 0, fallos = 0;
  for (let f = desde || addDias(hoy, -3); f <= manana; f = addDias(f, 1)) {
    if (tenidas.has(f) && f < addDias(hoy, -1)) continue; // ponytail: los días ya cerrados no se vuelven a pedir
    try {
      const r = await descargar(f);
      if (r) { guardarDia(f, parseOmie(r.txt, f), r.url); guardados++; } else console.log(`fetch: ${f} aún no publicado`);
    } catch (e) { fallos++; console.error(`fetch: ${e.message}`); }
    await dormir(1000); // como mucho 1 petición/s
  }
  const f2 = fechas();
  console.log(`fetch: ${guardados} guardados, ${fallos} fallos; hoy ${f2.includes(hoy) ? 'ok' : 'FALTA'}, mañana ${f2.includes(manana) ? 'disponible' : 'aún no publicado'}`);
  if (!f2.includes(hoy)) process.exit(1);
  if (fallos && desde) process.exit(1);
}

if (process.argv[1]?.endsWith('fetch.mjs')) await main();
