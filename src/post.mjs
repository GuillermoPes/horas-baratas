// Publica en Telegram el precio de mañana (una vez). Sin token o sin canal: no hace nada.
import { hoyMadrid, addDias, leerDia, precios, leerEstado, guardarEstado, resumen, mejorVentana, fechaLarga, kwh, hh } from './luz.mjs';
import { APARATOS, kwhUso } from './aparatos.mjs';
import { esc } from './site/templates.mjs';

const BARRAS = '▁▂▃▄▅▆▇█';
const p2 = (n) => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function mensaje(f, p, site) {
  const r = resumen(p), { min, max } = r;
  const lav = mejorVentana(p, 2), ev = mejorVentana(p, 4);
  const lineas = p.map((x, i) => `${hh(i)}h ${BARRAS[Math.round(((x - min) / (max - min || 1)) * 7)]} ${p2(x)}`).join('\n');
  const a = APARATOS[Number(f.replaceAll('-', '')) % APARATOS.length]; // rota por día
  const dif = kwhUso(a) * (max - min);
  const rango = (w, n) => `${hh(w.h)}-${hh(w.h + n)}h`;
  return `⚡ <b>Precio de la luz mañana, ${esc(fechaLarga(f))}</b>

🟢 Más barata: ${hh(r.minH)}h (${kwh(min)} €/kWh)
🔴 Más cara: ${hh(r.maxH)}h (${kwh(max)} €/kWh)
📊 Media: ${kwh(r.avg)} €/kWh

🧺 Lavadora: ${rango(lav, 2)}
🚗 Coche eléctrico: ${rango(ev, 4)}

<pre>${lineas}</pre>
💡 <b>Consejo</b>: ${esc(a.t)} — elegir la hora barata ahorra ${p2(dif)} € por ${esc(a.u || 'uso')}. <a href="${esc(site)}/cuanto-cuesta/${a.slug}/">Ver cuánto cuesta</a>

👉 ${esc(site)}/manana/`;
}

export async function main(env = process.env) {
  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHANNEL: canal } = env;
  if (!token || !canal) return console.log('post: sin token o canal, nada que hacer');
  const manana = addDias(hoyMadrid(), 1), p = precios(leerDia(manana)), st = leerEstado();
  if (!p) return console.log('post: aún no hay datos de mañana');
  if ((st.lastPosted || '') >= manana) return console.log('post: ya publicado');
  const site = (env.SITE_URL || 'https://horasbaratas.pages.dev').replace(/\/+$/, '');
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: canal, text: mensaje(manana, p, site), parse_mode: 'HTML', disable_web_page_preview: true }) });
  if (!r.ok) { console.error(`post: Telegram HTTP ${r.status} ${(await r.text()).replaceAll(token, '***').slice(0, 200)}`); process.exit(1); }
  guardarEstado({ ...st, lastPosted: manana });
  console.log('post: publicado', manana);
}

if (process.argv[1]?.endsWith('post.mjs')) await main();
