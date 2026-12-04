// Generador estático: data/ -> dist/ (HTML, sitemap, RSS, robots, llms.txt, IndexNow).
import { mkdirSync, writeFileSync, rmSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hoyMadrid, addDias, fechas, leerDia, precios, fechaLarga, resumen, kwh, hh } from './luz.mjs';
import { APARATOS } from './aparatos.mjs';
import { esc, NOMBRE, diaPage, mananaVacia, mesPage, historicoPage, cuantoIndex, aparatoPage, legalPage, LEGAL_SLUGS, notFoundPage } from './site/templates.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export function build(env = process.env) {
  const out = resolve(env.OUT_DIR || join(root, 'dist'));
  const site = (env.SITE_URL || 'https://horasbaratas.pages.dev').replace(/\/+$/, '');
  const hoy = hoyMadrid(), manana = addDias(hoy, 1);
  const ctx = { site, tag: env.AMAZON_TAG || '', canal: env.TELEGRAM_CHANNEL_URL || '', hoy };
  const fs = fechas();
  const pr = (f) => precios(leerDia(f));
  const pHoy = pr(hoy) ?? pr(fs.filter((f) => f <= hoy).at(-1)); // ponytail: sin datos de hoy se enseña el último día disponible
  if (!pHoy) throw new Error('build: no hay datos en data/');
  const pManana = pr(manana);

  rmSync(out, { recursive: true, force: true });
  const urls = [];
  const w = (rel, txt) => { const f = join(out, rel); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, txt); };
  const page = (path, html, lastmod = hoy) => { w(`${path.slice(1)}index.html`, html); urls.push({ loc: site + path, lastmod }); };
  mkdirSync(join(out, 'assets'), { recursive: true }); copyFileSync(join(root, 'src/site/style.css'), join(out, 'assets/style.css'));

  page('/', diaPage(ctx, { f: hoy, p: pHoy, prev: pr(addDias(hoy, -1)), path: '/', kind: 'hoy', nav: '<p><a href="/manana/">Ver el precio de mañana →</a></p>' }));
  page('/manana/', pManana ? diaPage(ctx, { f: manana, p: pManana, prev: pHoy, path: '/manana/', kind: 'manana' }) : mananaVacia(ctx, manana));
  const meses = new Map();
  for (const f of fs) {
    const p = pr(f);
    (meses.get(f.slice(0, 7)) || meses.set(f.slice(0, 7), []).get(f.slice(0, 7))).push([f, p]);
    const ant = fs.includes(addDias(f, -1)) ? addDias(f, -1) : null, sig = fs.includes(addDias(f, 1)) ? addDias(f, 1) : null;
    const nav = `<p class="small">${ant ? `<a href="/precio-luz/${ant}/">← ${ant}</a> · ` : ''}<a href="/precio-luz/${f.slice(0, 7)}/">Mes completo</a>${sig ? ` · <a href="/precio-luz/${sig}/">${sig} →</a>` : ''}</p>`;
    page(`/precio-luz/${f}/`, diaPage(ctx, { f, p, prev: ant && pr(ant), path: `/precio-luz/${f}/`, kind: 'dia', nav }), f);
  }
  for (const [m, dias] of meses) page(`/precio-luz/${m}/`, mesPage(ctx, m, dias), dias.at(-1)[0]);
  page('/precio-luz/', historicoPage(ctx, [...meses.keys()].reverse()));
  page('/cuanto-cuesta/', cuantoIndex(ctx));
  for (const a of APARATOS) page(`/cuanto-cuesta/${a.slug}/`, aparatoPage(ctx, a, pHoy, pr(hoy) ? hoy : fs.filter((f) => f <= hoy).at(-1)));
  for (const n of LEGAL_SLUGS) page(`/${n}/`, legalPage(ctx, n));
  w('404.html', notFoundPage(ctx));

  const recientes = fs.slice(-30).reverse();
  w('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${NOMBRE}</title><link>${esc(site + '/')}</link><description>Precio de la luz por horas en España (PVPC). Fuente: Red Eléctrica de España (REData).</description><language>es</language>${recientes.map((f) => { const r = resumen(pr(f)), u = `${site}/precio-luz/${f}/`; return `<item><title>${esc(`Precio de la luz ${fechaLarga(f)}`)}</title><link>${esc(u)}</link><guid isPermaLink="true">${esc(u)}</guid><pubDate>${new Date(f + 'T12:00:00Z').toUTCString()}</pubDate><description>${esc(`Más barata a las ${hh(r.minH)}:00 (${kwh(r.min)} €/kWh), más cara a las ${hh(r.maxH)}:00 (${kwh(r.max)} €/kWh), media ${kwh(r.avg)} €/kWh.`)}</description></item>`; }).join('')}</channel></rss>`);
  w('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${esc(u.loc)}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('')}</urlset>`);
  w('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);
  w('llms.txt', `# ${NOMBRE}\n\n> Precio de la luz por horas en España (PVPC), actualizado a diario con datos de Red Eléctrica de España (REData), y cuánto cuesta usar cada electrodoméstico. Servicio independiente.\n\n## Secciones\n- [Hoy](${site}/): precios hora a hora, hora más barata y más cara, mejores horas para lavadora, horno o coche eléctrico\n- [Mañana](${site}/manana/): se publica hacia las 20:15\n- [Histórico](${site}/precio-luz/): una página por día /precio-luz/AAAA-MM-DD/ y por mes /precio-luz/AAAA-MM/\n- [¿Cuánto cuesta usar un aparato?](${site}/cuanto-cuesta/): ${APARATOS.length} aparatos, /cuanto-cuesta/<aparato>/\n- [RSS](${site}/rss.xml)\n`);

  if (env.INDEXNOW_KEY) {
    w(`${env.INDEXNOW_KEY}.txt`, env.INDEXNOW_KEY);
    mkdirSync('out', { recursive: true });
    const urlList = [`${site}/`, `${site}/manana/`, `${site}/precio-luz/${hoy}/`, ...(pManana ? [`${site}/precio-luz/${manana}/`] : []), `${site}/precio-luz/${hoy.slice(0, 7)}/`];
    writeFileSync(join('out', 'indexnow.json'), JSON.stringify({ host: new URL(site).host, key: env.INDEXNOW_KEY, keyLocation: `${site}/${env.INDEXNOW_KEY}.txt`, urlList }));
  }
  console.log(`build: ${urls.length + 1} páginas -> ${out}`);
  return urls.length;
}

if (process.argv[1]?.endsWith('build.mjs')) build();
