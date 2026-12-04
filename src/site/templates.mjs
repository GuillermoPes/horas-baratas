// Plantillas HTML. Todo texto dinámico pasa por esc().
import { fechaLarga, mesNombre, kwh, eur, hh, resumen, mejorVentana } from '../luz.mjs';
import { APARATOS, kwhUso } from '../aparatos.mjs';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const jsonLd = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
export const NOMBRE = 'Horas Baratas';
const ATRIB = 'Fuente: Red Eléctrica de España (REData). Precio voluntario para el pequeño consumidor (PVPC), mercado peninsular.';
const AFIL = 'En calidad de Afiliado de Amazon, obtengo ingresos por las compras adscritas que cumplen los requisitos aplicables.';
const RADAR = 'https://radarayudas.pages.dev/sector/suministro-de-energia-electrica-gas-vapor-y-aire-acondicionado/';
const LEGAL = [['afiliacion', 'Afiliación'], ['aviso-legal', 'Aviso legal'], ['privacidad', 'Privacidad'], ['cookies', 'Cookies']];
export const amazon = (ctx, q) => `https://www.amazon.es/s?k=${encodeURIComponent(q)}${ctx.tag ? `&tag=${encodeURIComponent(ctx.tag)}` : ''}`;

export function layout(ctx, { title, desc, path, crumbs = [], body, ld = [], noindex = false, home = false }) {
  const url = ctx.site + path;
  const list = [['Inicio', '/'], ...crumbs];
  const bc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: ctx.site + p })) };
  const all = [...(home ? [{ '@context': 'https://schema.org', '@type': 'WebSite', name: NOMBRE, url: ctx.site + '/', inLanguage: 'es' }] : []), bc, ...ld];
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:type" content="website"><meta property="og:locale" content="es_ES"><meta property="og:site_name" content="${NOMBRE}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}">
<meta name="theme-color" content="#0f3d2e"><link rel="icon" href="data:,">
<link rel="alternate" type="application/rss+xml" title="${NOMBRE}" href="/rss.xml">
<link rel="stylesheet" href="/assets/style.css">
${all.map(jsonLd).join('\n')}
</head><body>
<header class="top"><div class="wrap bar"><a class="brand" href="/">⚡ ${NOMBRE}</a><nav aria-label="Principal"><a href="/">Hoy</a><a href="/manana/">Mañana</a><a href="/cuanto-cuesta/">¿Cuánto cuesta?</a><a href="/precio-luz/">Histórico</a></nav></div></header>
<main class="wrap">${body}</main>
<footer class="foot"><div class="wrap"><p>${ATRIB}</p>${ctx.tag ? `<p>${AFIL}</p>` : ''}<p><a href="https://comparator3000.netlify.app" rel="noopener">Compara tarifas de luz</a> · <a href="${RADAR}" rel="noopener">Ayudas para eficiencia energética</a></p><nav aria-label="Legal">${LEGAL.map(([s, n]) => `<a href="/${s}/">${n}</a>`).join(' · ')} · <a href="/rss.xml">RSS</a></nav></div></footer>
</body></html>`;
}

// Gráfico de barras SVG sin JS: verde = tercio barato, ámbar = medio, rojo = caro.
export function chart(p) {
  const { min, max } = resumen(p), W = 600, H = 220, bw = W / p.length, ord = [...p].sort((a, b) => a - b);
  const lo = ord[Math.floor(p.length / 3)], hi = ord[Math.floor((2 * p.length) / 3)];
  const bars = p.map((x, i) => {
    const h = Math.max(4, ((x - min * 0.6) / (max - min * 0.6)) * (H - 30));
    return `<rect x="${(i * bw + 1).toFixed(1)}" y="${(H - 20 - h).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${h.toFixed(1)}" fill="${x < lo ? '#138a52' : x < hi ? '#b45309' : '#b91c1c'}"><title>${hh(i)}h: ${kwh(x)} €/kWh</title></rect>`;
  }).join('');
  const lab = p.map((_, i) => (i % 3 === 0 ? `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${H - 5}" text-anchor="middle" font-size="11" fill="#4b5565">${hh(i)}</text>` : '')).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Precio de la luz por horas, de ${kwh(min)} a ${kwh(max)} €/kWh. Verde: horas baratas; rojo: caras.">${bars}${lab}</svg><p class="small"><span class="dot g"></span>barata <span class="dot a"></span>media <span class="dot r"></span>cara · €/kWh por hora</p>`;
}

const TAREAS = [['Lavadora', 2], ['Lavavajillas', 2], ['Secadora', 2], ['Horno', 1], ['Coche eléctrico', 4]];
const rango = (h, n) => `${hh(h)}:00-${hh(h + n)}:00`;

// Cuerpo común de una página de día. prev = precios del día anterior (o undefined).
export function diaBody(ctx, f, p, prev, { h1, extra = '' }) {
  const r = resumen(p);
  const pr = prev && resumen(prev);
  const dif = pr ? ((r.avg / pr.avg - 1) * 100) : null;
  const cmp = pr ? `<p>Frente al día anterior (${kwh(pr.avg)} €/kWh de media), el precio medio ${Math.abs(dif) < 0.5 ? 'es prácticamente igual' : `${dif > 0 ? 'sube' : 'baja'} un ${Math.abs(dif).toFixed(1).replace('.', ',')} %`}.</p>` : '';
  const filas = p.map((x, i) => `<tr${i === r.minH ? ' class="min"' : i === r.maxH ? ' class="max"' : ''}><td>${hh(i)}:00-${hh(i + 1)}:00</td><td>${kwh(x)} €/kWh</td></tr>`).join('');
  const mejores = TAREAS.map(([n, d]) => { const w = mejorVentana(p, d); return w ? `<li><strong>${n}</strong> (${d} h): ${rango(w.h, d)}, a ${kwh(w.avg)} €/kWh de media</li>` : ''; }).join('');
  return `<h1>${esc(h1)}</h1>
<div class="stats"><div><span>Hora más barata</span><strong class="g">${hh(r.minH)}:00</strong>${kwh(r.min)} €/kWh</div><div><span>Hora más cara</span><strong class="r">${hh(r.maxH)}:00</strong>${kwh(r.max)} €/kWh</div><div><span>Precio medio</span><strong>${kwh(r.avg)}</strong>€/kWh</div></div>
${cmp}${chart(p)}${extra}
<h2>Mejores horas para poner…</h2><ul class="best">${mejores}</ul><p class="small">Ventana contigua más barata del día. Son horas orientativas; consulta el programa de tu aparato.</p>
<h2>Precio hora a hora</h2><table class="t"><thead><tr><th>Hora</th><th>Precio PVPC</th></tr></thead><tbody>${filas}</tbody></table>
<p class="small">${p.length !== 24 ? `Este día tiene ${p.length} horas por el cambio de hora. ` : ''}Precio de la energía y peajes del PVPC, sin impuestos ni alquiler de contador.</p>
<h2>¿Cuánto cuesta usar…?</h2><ul class="chips">${APARATOS.slice(0, 8).map((a) => `<li><a href="/cuanto-cuesta/${a.slug}/">${esc(a.t)}</a></li>`).join('')}<li><a href="/cuanto-cuesta/">Ver todos</a></li></ul>`;
}

export const telegramBtn = (ctx) => (ctx.canal ? `<p><a class="btn" href="${esc(ctx.canal)}" rel="noopener">Recibe el precio cada tarde en Telegram</a></p>` : '');

export function diaPage(ctx, { f, p, prev, path, kind, nav = '' }) {
  const cuando = { hoy: 'hoy', manana: 'mañana', dia: 'el' }[kind];
  const fl = fechaLarga(f), r = resumen(p);
  const titulo = kind === 'dia' ? `Precio de la luz el ${fl}, por horas` : `Precio de la luz ${cuando}, ${fl}, por horas`;
  const desc = `Precio de la luz (PVPC) ${kind === 'dia' ? 'el' : cuando + ','} ${fl}: hora más barata a las ${hh(r.minH)}:00 (${kwh(r.min)} €/kWh), más cara a las ${hh(r.maxH)}:00 (${kwh(r.max)} €/kWh), media ${kwh(r.avg)} €/kWh.`;
  const ld = { '@context': 'https://schema.org', '@type': 'Dataset', name: titulo, description: desc, inLanguage: 'es', temporalCoverage: f, creator: { '@type': 'Organization', name: 'Red Eléctrica de España' }, isBasedOn: 'https://www.ree.es/es/datos/apidatos' };
  const body = diaBody(ctx, f, p, prev, { h1: titulo }).replace('</h1>', `</h1>${nav}${kind === 'hoy' || kind === 'manana' ? telegramBtn(ctx) : ''}`);
  return layout(ctx, { title: `${titulo} | ${NOMBRE}`, desc, path, ld: [ld], home: path === '/', crumbs: path === '/' ? [] : kind === 'dia' ? [['Histórico', '/precio-luz/'], [f, path]] : [[kind === 'manana' ? 'Mañana' : 'Hoy', path]], body });
}

export const mananaVacia = (ctx, f) => layout(ctx, {
  title: `Precio de la luz mañana, ${fechaLarga(f)}, por horas | ${NOMBRE}`, path: '/manana/', crumbs: [['Mañana', '/manana/']],
  desc: `Precio de la luz de mañana, ${fechaLarga(f)}, por horas. Se publica hacia las 20:15.`,
  body: `<h1>Precio de la luz mañana, ${esc(fechaLarga(f))}, por horas</h1><p class="lead">Se publica hacia las 20:15.</p>${telegramBtn(ctx)}<p>Mientras tanto, mira el <a href="/">precio de hoy</a>.</p>`,
});

export function mesPage(ctx, m, dias) {
  const filas = dias.map(([f, p]) => { const r = resumen(p); return `<tr><td><a href="/precio-luz/${f}/">${+f.slice(8)} ${esc(fechaLarga(f).split(' ')[0])}</a></td><td>${kwh(r.avg)}</td><td>${kwh(r.min)}</td><td>${kwh(r.max)}</td></tr>`; }).join('');
  const med = dias.reduce((a, [, p]) => a + resumen(p).avg, 0) / dias.length;
  const t = `Precio de la luz en ${mesNombre(m)}: media diaria`;
  return layout(ctx, {
    title: `${t} | ${NOMBRE}`, path: `/precio-luz/${m}/`, crumbs: [['Histórico', '/precio-luz/'], [m, `/precio-luz/${m}/`]],
    desc: `Precio medio de la luz (PVPC) en ${mesNombre(m)}: ${kwh(med)} €/kWh. Media, mínimo y máximo de cada día.`,
    body: `<h1>${esc(t)}</h1><p class="lead">Media del mes: <strong>${kwh(med)} €/kWh</strong> (${dias.length} días con datos).</p><table class="t"><thead><tr><th>Día</th><th>Media €/kWh</th><th>Mín.</th><th>Máx.</th></tr></thead><tbody>${filas}</tbody></table>`,
  });
}

export const historicoPage = (ctx, meses) => layout(ctx, {
  title: `Histórico del precio de la luz por días y meses | ${NOMBRE}`, path: '/precio-luz/', crumbs: [['Histórico', '/precio-luz/']],
  desc: 'Histórico del precio de la luz en España (PVPC): una página por día, con precios por horas, y medias diarias de cada mes.',
  body: `<h1>Histórico del precio de la luz</h1><p class="lead">Cada día tiene su página con los precios hora a hora. Elige un mes:</p><ul class="chips">${meses.map((m) => `<li><a href="/precio-luz/${m}/">${esc(mesNombre(m))}</a></li>`).join('')}</ul>`,
});

export const cuantoIndex = (ctx) => layout(ctx, {
  title: `¿Cuánto cuesta usar cada electrodoméstico hoy? | ${NOMBRE}`, path: '/cuanto-cuesta/', crumbs: [['¿Cuánto cuesta?', '/cuanto-cuesta/']],
  desc: `Coste por uso de ${APARATOS.length} aparatos (freidora, radiador, lavadora, coche eléctrico…) con el precio de la luz de hoy, en la hora más barata y en la más cara.`,
  body: `<h1>¿Cuánto cuesta usar cada aparato hoy?</h1><p class="lead">Calculado con el precio de la luz de hoy. Elige un aparato:</p><ul class="chips">${APARATOS.map((a) => `<li><a href="/cuanto-cuesta/${a.slug}/">${esc(a.t)}</a></li>`).join('')}</ul>`,
});

export function aparatoPage(ctx, a, p, fecha) {
  const r = resumen(p), k = kwhUso(a), u = a.u || 'uso';
  const mes = k * a.mes;
  const filas = a.dia
    ? `<tr><td>Por día, a precio medio de hoy</td><td>${eur(k * r.avg)}</td></tr>`
    : `<tr><td>A precio medio de hoy (${kwh(r.avg)} €/kWh)</td><td>${eur(k * r.avg)}</td></tr><tr class="min"><td>En la hora más barata (${hh(r.minH)}:00, ${kwh(r.min)} €/kWh)</td><td>${eur(k * r.min)}</td></tr><tr class="max"><td>En la hora más cara (${hh(r.maxH)}:00, ${kwh(r.max)} €/kWh)</td><td>${eur(k * r.max)}</td></tr>`;
  const ahorro = a.dia ? '' : `<p>Elegir bien la hora supone <strong>${eur(k * (r.max - r.min))}</strong> de diferencia por ${esc(u)}${k * (r.max - r.min) * a.mes >= 0.01 ? `, unos ${eur(k * (r.max - r.min) * a.mes)} al mes si lo haces ${a.mes} veces` : ''}.</p>`;
  const h1 = `¿Cuánto cuesta usar ${a.n}?`;
  const desc = `Coste de usar ${a.n} con el precio de la luz de hoy: ${eur(k * r.avg)} por ${u} de media${a.dia ? '' : `, ${eur(k * r.min)} en la hora más barata y ${eur(k * r.max)} en la más cara`}. Estimación mensual y consejos.`;
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: h1, acceptedAnswer: { '@type': 'Answer', text: desc } }] };
  return layout(ctx, {
    title: `${h1} Precio hoy, ${fechaLarga(fecha)} | ${NOMBRE}`, desc, path: `/cuanto-cuesta/${a.slug}/`, ld: [ld], crumbs: [['¿Cuánto cuesta?', '/cuanto-cuesta/'], [a.t, `/cuanto-cuesta/${a.slug}/`]],
    body: `<h1>${esc(h1)}</h1><p class="lead">Con el precio de la luz de hoy, ${esc(fechaLarga(fecha))}. Potencia típica: <strong>${a.w.toLocaleString('es-ES')} W</strong> · duración: <strong>${a.min >= 120 ? `${(a.min / 60).toLocaleString('es-ES', { maximumFractionDigits: 1 })} h` : `${a.min} min`}</strong> · consumo: <strong>${kwh(k, k < 1 ? 3 : 2)} kWh</strong> por ${esc(u)}.</p>
<table class="t"><thead><tr><th>Coste por ${esc(u)}</th><th>Importe</th></tr></thead><tbody>${filas}</tbody></table>${ahorro}
<h2>Estimación mensual</h2><p>${a.mes} ${a.dia ? 'días' : 'usos'} al mes: <strong>${eur(mes * r.avg)}</strong> a precio medio de hoy${a.dia ? '' : ` (entre ${eur(mes * r.min)} y ${eur(mes * r.max)} según la hora)`}.</p>
<p class="aviso">Valores orientativos con potencias típicas (IDAE, OCU, etiquetas energéticas). Tu aparato puede gastar más o menos: mira su etiqueta. Solo energía del PVPC, sin impuestos ni término de potencia.</p>
<h2>Consejos</h2><ul>${a.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
<aside class="amz"><h2>Modelos de bajo consumo en Amazon</h2><p>Un modelo eficiente reduce el gasto cada vez que lo usas.</p><a class="btn" href="${esc(amazon(ctx, a.q))}" rel="sponsored nofollow noopener" target="_blank">Ver ${esc(a.q)}</a><p class="small">Enlace de afiliado: si compras, puedo recibir una comisión sin coste extra para ti.</p></aside>
<p><a href="/">Ver el precio de la luz de hoy hora a hora</a> · <a href="/cuanto-cuesta/">Otros aparatos</a></p>`,
  });
}

const LEGALES = {
  afiliacion: ['Afiliación', 'Cómo se financia esta web y qué enlaces de afiliado contiene.', `<p>Esta web es gratuita. Algunos enlaces a Amazon.es son enlaces de afiliado: si compras tras pulsarlos puedo recibir una comisión, sin coste adicional para ti. No muestro precios de Amazon, solo enlaces de búsqueda.</p><p>${AFIL}</p><p>Los enlaces de afiliado llevan <code>rel="sponsored"</code> y nunca influyen en los cálculos de precio de la luz.</p>`],
  'aviso-legal': ['Aviso legal', 'Información legal, fuente de los datos y limitación de responsabilidad.', `<p>${NOMBRE} es un servicio informativo independiente, sin relación con Red Eléctrica de España ni con ninguna comercializadora.</p><h2>Fuente de los datos</h2><p>${ATRIB} Los datos se obtienen de la API pública REData y se actualizan a diario.</p><h2>Responsabilidad</h2><p>Los precios y costes son orientativos y pueden contener errores o retrasos. Tu factura real depende de tu tarifa, impuestos, peajes y potencia contratada. No constituye asesoramiento. Contacto: a través del canal de Telegram.</p>`],
  privacidad: ['Política de privacidad', 'No recogemos datos personales ni usamos cookies.', '<p>Esta web no recoge ni trata datos personales: no hay formularios, cuentas, analítica ni cookies. El alojamiento (Cloudflare Pages) puede registrar datos técnicos de conexión, como cualquier servidor web.</p><p>Si sigues el canal de Telegram, Telegram trata tus datos según su propia política. Si pulsas un enlace a Amazon, Amazon aplica su política de privacidad y cookies.</p>'],
  cookies: ['Política de cookies', 'Esta web no usa cookies.', '<p>Esta web no usa cookies propias ni de terceros, ni fuentes ni scripts externos. Por eso no hay banner de cookies. Los sitios a los que enlazamos (Amazon, Telegram) tienen sus propias políticas.</p>'],
};
export const legalPage = (ctx, name) => { const [h1, desc, html] = LEGALES[name]; return layout(ctx, { title: `${h1} | ${NOMBRE}`, desc, path: `/${name}/`, crumbs: [[h1, `/${name}/`]], body: `<article class="legal"><h1>${h1}</h1>${html}</article>` }); };
export const LEGAL_SLUGS = Object.keys(LEGALES);
export const notFoundPage = (ctx) => layout(ctx, { title: `Página no encontrada | ${NOMBRE}`, desc: 'La página que buscas no existe.', path: '/404.html', noindex: true, body: '<h1>Página no encontrada</h1><p>Prueba desde la <a href="/">portada</a>.</p>' });
