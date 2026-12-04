// Generador estático: data/ -> dist/ (HTML, sitemap, RSS, robots, llms.txt, ads.txt, IndexNow).
import { mkdirSync, writeFileSync, rmSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hoyMadrid, addDias, fechas, fechaLarga, resumen, kwh, rangoHora, TZ } from './luz.mjs';
import { modeloDia } from './dia.mjs';
import { avisoAnio } from './pvpc.mjs';
import { APARATOS } from './aparatos.mjs';
import { esc, NOMBRE, portada, diaPage, mananaVacia, mesPage, historicoPage, cuantoIndex, aparatoPage, legalPage, LEGAL_SLUGS, notFoundPage } from './site/templates.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fmtAct = new Intl.DateTimeFormat('es-ES', { timeZone: TZ, dateStyle: 'long', timeStyle: 'short' });

// Contexto desde el entorno. Monetización activa sin datos del titular (LSSI) = error.
export function contexto(env, hoy, actualizado) {
  const owner = env.OWNER_NAME && env.OWNER_NIF && env.OWNER_EMAIL ? { name: env.OWNER_NAME, nif: env.OWNER_NIF, email: env.OWNER_EMAIL } : null;
  const ctx = { site: (env.SITE_URL || 'https://horasbaratas.pages.dev').replace(/\/+$/, ''), tag: env.AMAZON_TAG || '', adsense: env.ADSENSE_CLIENT || '', adslot: env.ADSENSE_SLOT || '', gsc: env.GSC_VERIFICATION || '', canal: env.TELEGRAM_CHANNEL_URL || '', owner, hoy, actualizado };
  if ((ctx.tag || ctx.adsense) && !owner) throw new Error('build: hay monetización (AMAZON_TAG/ADSENSE_CLIENT) pero falta OWNER_NAME, OWNER_NIF u OWNER_EMAIL; la LSSI exige identificar al titular.');
  return ctx;
}

export function build(env = process.env) {
  const out = resolve(env.OUT_DIR || join(root, 'dist'));
  const hoy = hoyMadrid(), manana = addDias(hoy, 1);
  avisoAnio(hoy);
  const fs = fechas();
  const fHoy = fs.includes(hoy) ? hoy : fs.filter((f) => f <= hoy).at(-1); // ponytail: sin datos de hoy se enseña el último día disponible
  if (!fHoy) throw new Error('build: no hay datos en data/');
  const mHoy = modeloDia(fHoy), mManana = fs.includes(manana) ? modeloDia(manana) : null;
  const act = [mHoy, mManana].filter(Boolean).map((m) => m.dia.descargado).sort().at(-1);
  const ctx = contexto(env, fHoy, fmtAct.format(new Date(act)));
  const site = ctx.site;

  rmSync(out, { recursive: true, force: true });
  const urls = [];
  const w = (rel, txt) => { const f = join(out, rel); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, txt); };
  const page = (path, html, lastmod = fHoy, enMapa = true) => { w(`${path.slice(1)}index.html`, html); if (enMapa) urls.push({ loc: site + path, lastmod }); };
  mkdirSync(join(out, 'assets'), { recursive: true }); copyFileSync(join(root, 'src/site/style.css'), join(out, 'assets/style.css'));

  page('/', portada(ctx, mHoy, mManana));
  // /manana/ repite la página fechada: su canonical apunta a ella y no entra en el sitemap.
  page('/manana/', mManana ? diaPage(ctx, mManana, { path: '/manana/', kind: 'manana', canonical: `/precio-luz/${manana}/` }) : mananaVacia(ctx, manana), fHoy, false);
  const meses = new Map(), modelos = new Map();
  for (const f of fs) {
    const m = f === fHoy ? mHoy : f === manana ? mManana : modeloDia(f);
    modelos.set(f, m);
    const mes = f.slice(0, 7);
    if (!meses.has(mes)) meses.set(mes, []);
    meses.get(mes).push([f, m]);
    const ant = fs.includes(addDias(f, -1)) ? addDias(f, -1) : null, sig = fs.includes(addDias(f, 1)) ? addDias(f, 1) : null;
    const nav = `<p class="small">${ant ? `<a href="/precio-luz/${ant}/">← ${ant}</a> · ` : ''}<a href="/precio-luz/${mes}/">Mes completo</a>${sig ? ` · <a href="/precio-luz/${sig}/">${sig} →</a>` : ''}</p>`;
    page(`/precio-luz/${f}/`, diaPage(ctx, m, { path: `/precio-luz/${f}/`, kind: 'dia', nav }), f);
  }
  for (const [m, dias] of meses) page(`/precio-luz/${m}/`, mesPage(ctx, m, dias), dias.at(-1)[0]);
  page('/precio-luz/', historicoPage(ctx, [...meses.keys()].reverse()));
  page('/cuanto-cuesta/', cuantoIndex(ctx));
  for (const a of APARATOS) page(`/cuanto-cuesta/${a.slug}/`, aparatoPage(ctx, a, mHoy));
  for (const n of LEGAL_SLUGS) page(`/${n}/`, legalPage(ctx, n));
  w('404.html', notFoundPage(ctx));

  const recientes = fs.slice(-30).reverse();
  w('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${NOMBRE}</title><link>${esc(site + '/')}</link><description>Precio de la luz por horas en España. Fuente: OMIE, precios del mercado diario (sin alterar). Medias horarias y estimaciones: cálculo propio.</description><language>es</language>${recientes.map((f) => { const m = modelos.get(f), r = resumen(m.p), u = `${site}/precio-luz/${f}/`; return `<item><title>${esc(`Precio de la luz ${fechaLarga(f)}`)}</title><link>${esc(u)}</link><guid isPermaLink="true">${esc(u)}</guid><pubDate>${new Date(f + 'T12:00:00Z').toUTCString()}</pubDate><description>${esc(`Hora más barata ${rangoHora(m.horas[r.minH])} (${kwh(r.min)} €/kWh, ${m.est ? 'estimación PVPC' : 'mayorista'}), media ${kwh(r.avg)} €/kWh.`)}</description></item>`; }).join('')}</channel></rss>`);
  w('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${esc(u.loc)}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('')}</urlset>`);
  w('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);
  if (ctx.adsense) w('ads.txt', `google.com, ${ctx.adsense.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`);
  w('llms.txt', `# ${NOMBRE}\n\n> Precio de la luz por horas en España, con datos de OMIE (mercado diario, sin alterar), ranking de horas para PVPC 2.0TD (estimación propia) y cuánto cuesta usar cada electrodoméstico. Servicio independiente.\n\n## Secciones\n- [Hoy y mañana](${site}/): hora más barata, gráfico, ranking y mejores franjas para lavadora, horno o coche eléctrico\n- [Histórico](${site}/precio-luz/): una página por día /precio-luz/AAAA-MM-DD/ y por mes /precio-luz/AAAA-MM/\n- [¿Cuánto cuesta usar un aparato?](${site}/cuanto-cuesta/): ${APARATOS.length} aparatos, /cuanto-cuesta/<aparato>/\n- [RSS](${site}/rss.xml)\n`);

  if (env.INDEXNOW_KEY) {
    w(`${env.INDEXNOW_KEY}.txt`, env.INDEXNOW_KEY);
    mkdirSync(join(root, 'out'), { recursive: true });
    const urlList = [`${site}/`, `${site}/precio-luz/${fHoy}/`, ...(mManana ? [`${site}/precio-luz/${manana}/`] : []), `${site}/precio-luz/${fHoy.slice(0, 7)}/`];
    writeFileSync(join(root, 'out', 'indexnow.json'), JSON.stringify({ host: new URL(site).host, key: env.INDEXNOW_KEY, keyLocation: `${site}/${env.INDEXNOW_KEY}.txt`, urlList }));
  }
  console.log(`build: ${urls.length + 2} páginas -> ${out}`);
  return urls.length;
}

if (process.argv[1]?.endsWith('build.mjs')) build();
