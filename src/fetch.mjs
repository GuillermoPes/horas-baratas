// REData (sin token) -> data/YYYY-MM-DD.json. Primera ejecución: backfill de 400 días en tramos de 28 días (límite API: 744 h).
import { parseRee, guardarDia, fechas, hoyMadrid, addDias } from './luz.mjs';

const API = 'https://apidatos.ree.es/es/datos/mercados/precios-mercados-tiempo-real';
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const BACKFILL = 400;

export async function pedir(ini, fin) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(`${API}?start_date=${ini}T00:00&end_date=${fin}T23:59&time_trunc=hour`, { headers: { accept: 'application/json' } });
    if (r.ok) return parseRee(await r.json());
    if (r.status === 400 || i === 2) return null; // 400 = sin datos aún (p. ej. mañana antes de las 20:15)
    await dormir(5000 * (i + 1));
  }
}

export async function main() {
  const hoy = hoyMadrid(), manana = addDias(hoy, 1), tenidas = new Set(fechas());
  const primera = tenidas.size ? addDias(hoy, -3) : addDias(hoy, -BACKFILL);
  // ponytail: tras la primera ejecución solo se piden los últimos 3 días; un hueco antiguo no se rellena solo (borra data/ para repetir el backfill).
  let guardados = 0;
  for (let ini = primera; ini <= manana; ini = addDias(ini, 28)) {
    const fin = addDias(ini, 27) > manana ? manana : addDias(ini, 27);
    const dias = await pedir(ini, fin);
    if (!dias) { console.log(`fetch: sin datos ${ini}..${fin}`); continue; }
    for (const [f, p] of Object.entries(dias)) if (p.length >= 23 && p.length <= 25 && f >= ini && f <= fin) { guardarDia(f, p); guardados++; }
    console.log(`fetch: ${ini}..${fin} ok`);
    await dormir(1500);
  }
  console.log(`fetch: ${guardados} días guardados; mañana ${fechas().includes(manana) ? 'disponible' : 'aún no publicado'}`);
  if (!fechas().includes(hoy)) { console.error('fetch: no hay datos de hoy'); process.exit(1); }
}

if (process.argv[1]?.endsWith('fetch.mjs')) await main();
