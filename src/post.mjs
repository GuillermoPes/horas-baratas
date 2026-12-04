// Publica en Telegram el siguiente día no publicado (una vez). Sin token o sin canal: no hace nada.
import { hoyMadrid, addDias, fechas, leerEstado, guardarEstado, resumen, ventana, fechaLarga, kwh, rangoHora, etq } from './luz.mjs';
import { modeloDia } from './dia.mjs';
import { APARATOS, kwhUso } from './aparatos.mjs';
import { esc } from './site/templates.mjs';

const BARRAS = '▁▂▃▄▅▆▇█';
const eur2 = (n) => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// Idempotente: el candidato es el día siguiente al último publicado, nunca uno ya pasado. Si el cron se retrasa pasada la medianoche, "hoy" aún no publicado también vale.
export function siguiente(st, hoy, disponibles) {
  const c = [addDias(st.lastPosted || '1970-01-01', 1), hoy].sort().at(-1);
  return disponibles.includes(c) ? c : null;
}

export function mensaje(f, m, site, hoy = addDias(f, -1)) {
  const { p, horas } = m, r = resumen(p), { min, max } = r;
  const rel = f === hoy ? 'hoy' : f === addDias(hoy, 1) ? 'mañana' : `el ${fechaLarga(f)}`;
  const lav = ventana(p, 2), ev = ventana(p, 3);
  const lineas = horas.map((h, i) => `${h.lab}h ${BARRAS[Math.round(((p[i] - min) / (max - min || 1)) * 7)]} ${kwh(p[i])}`).join('\n');
  const a = APARATOS[Number(f.replaceAll('-', '')) % APARATOS.length]; // rota por día
  const n = Math.max(1, Math.ceil(a.min / 60)), w = ventana(p, n);
  const tipo = m.est ? 'PVPC, estimación' : 'precio mayorista';
  const tarea = (nm, v, h) => `${nm}: ${rangoHora(horas[v.h], h)}`;
  return `⚡ <b>Precio de la luz ${esc(rel)}, ${esc(fechaLarga(f))}</b>

🟢 Hora más barata (${tipo}): ${esc(etq(horas[r.minH]))} (${kwh(min)} €/kWh)
🔴 Más cara: ${esc(etq(horas[r.maxH]))} (${kwh(max)} €/kWh)
📊 Media: ${kwh(r.avg)} €/kWh

🧺 ${esc(tarea('Lavadora', lav, 2))}
🚗 ${esc(tarea('Coche eléctrico', ev, 3))}

<pre>${lineas}</pre>
💡 <b>Consejo</b>: ${esc(a.t)} — poner el aparato en su mejor franja ahorra ${eur2(kwhUso(a) * w.ahorro)} € por ${esc(a.u || 'uso')} frente a la franja media. <a href="${esc(site)}/cuanto-cuesta/${a.slug}/">Ver cuánto cuesta</a>

👉 ${esc(site)}/precio-luz/${f}/
<i>Fuente: OMIE (sin alterar). Medias horarias y estimación PVPC: cálculo propio.</i>`;
}

// sendMessage con 3 intentos; respeta retry_after de los 429.
export async function enviar(token, canal, text, { f = fetch, espera = dormir } = {}) {
  let ultimo = '';
  for (let i = 0; i < 3; i++) {
    let r;
    try {
      r = await f(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(20000), body: JSON.stringify({ chat_id: canal, text, parse_mode: 'HTML', disable_web_page_preview: true }) });
    } catch (e) { ultimo = e.message; await espera(2000 * (i + 1)); continue; }
    if (r.ok) return true;
    const t = await r.text();
    ultimo = `HTTP ${r.status} ${t.replaceAll(token, '***').slice(0, 200)}`;
    if (r.status !== 429 && r.status < 500) break; // error del cliente: no se reintenta
    let ra = 0; try { ra = JSON.parse(t).parameters?.retry_after ?? 0; } catch {}
    await espera(Math.min(Math.max(ra, 1) * 1000 + 500, 60000) * (r.status === 429 ? 1 : i + 1));
  }
  throw new Error(`Telegram: ${ultimo}`);
}

export async function main(env = process.env) {
  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHANNEL: canal } = env;
  if (env.SKIP_POST === 'true') return console.log('post: omitido (SKIP_POST)');
  if (!token || !canal) return console.log('post: sin token o canal, nada que hacer');
  const hoy = hoyMadrid(), st = leerEstado(), f = siguiente(st, hoy, fechas());
  if (!f) return console.log('post: nada nuevo que publicar');
  const site = (env.SITE_URL || 'https://horasbaratas.pages.dev').replace(/\/+$/, '');
  try { await enviar(token, canal, mensaje(f, modeloDia(f), site, hoy)); } catch (e) { console.error(`post: ${e.message}`.replaceAll(token, '***')); process.exit(1); }
  guardarEstado({ ...st, lastPosted: f });
  console.log('post: publicado', f);
}

if (process.argv[1]?.endsWith('post.mjs')) await main();
