// Plantillas HTML. Todo texto dinámico pasa por esc().
import { fechaLarga, mesNombre, kwh, mwh, eur, resumen, ventana, rangoHora, etq, horaLocal, PERIODO_NOMBRE } from '../luz.mjs';
import { APARATOS, kwhUso } from '../aparatos.mjs';
import { valores } from '../pvpc.mjs';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const jsonLd = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
export const NOMBRE = 'Horas Baratas';
const AFIL = 'En calidad de Afiliado de Amazon, obtengo ingresos por las compras adscritas que cumplen los requisitos aplicables.';
const OMIE = 'https://www.omie.es';
const RADAR = 'https://radarayudas.pages.dev/sector/suministro-de-energia-electrica-gas-vapor-y-aire-acondicionado/';
const LEGAL = [['afiliacion', 'Afiliación'], ['aviso-legal', 'Aviso legal'], ['privacidad', 'Privacidad'], ['cookies', 'Cookies']];
const BUSQUEDAS = ['enchufe inteligente con temporizador', 'programador horario enchufe', 'medidor consumo eléctrico enchufe', 'regleta inteligente wifi', 'bombillas led e27 bajo consumo', 'termo eléctrico con programador'];
const LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#059669"/><stop offset="1" stop-color="#65a30d"/></linearGradient></defs><rect width="32" height="32" rx="9" fill="url(#lg)"/><path d="M18 5 9 18h6l-1 9 9-13h-6z" fill="#fff"/></svg>';

// Título SEO <= 60 caracteres: quita la marca si no cabe.
export const titulo = (t) => { const x = `${t} | ${NOMBRE}`.length <= 60 ? `${t} | ${NOMBRE}` : t; if (x.length > 60) throw new Error(`título de más de 60 caracteres: ${x}`); return x; };
export const amazonUrl = (ctx, q) => `https://www.amazon.es/s?k=${encodeURIComponent(q).replace(/%20/g, '+')}&tag=${encodeURIComponent(ctx.tag)}`;
export const amazonBlock = (ctx) => (ctx.tag ? `<aside class="amz" aria-label="Enlaces de afiliado"><span class="tag">Enlace de afiliado</span><h2>Ahorra en casa con estos aparatos</h2><ul>${BUSQUEDAS.map((q) => `<li><a href="${esc(amazonUrl(ctx, q))}" rel="sponsored nofollow noopener" target="_blank">${esc(q)}</a></li>`).join('')}</ul><p class="small">${AFIL}</p></aside>` : '');
export const adSlot = (ctx) => (ctx.adsense ? `<aside class="ad" aria-label="Publicidad"><span class="tag">Publicidad</span><ins class="adsbygoogle" style="display:block;min-height:250px" data-ad-client="${esc(ctx.adsense)}"${ctx.adslot ? ` data-ad-slot="${esc(ctx.adslot)}"` : ''} data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({})</script></aside>` : '');

// JS mínimo (mejora progresiva): menú abierto en escritorio, resalta la hora actual y en la portada elige hoy/mañana según la fecha de Madrid.
const JS = `(()=>{const m=document.querySelector('.menu');if(m&&matchMedia('(min-width:760px)').matches)m.open=true;
const F=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid'}),hoy=F.format(new Date()),ma=F.format(Date.now()+864e5),now=Date.now();
document.querySelectorAll('[data-ms]').forEach(e=>{const s=+e.dataset.ms;if(now>=s&&now<s+36e5)e.classList.add('now')});
const secs=[...document.querySelectorAll('.dia')];if(!secs.length)return;
const ver=f=>secs.forEach(s=>{s.hidden=s.dataset.fecha!==f});
secs.forEach(s=>s.querySelectorAll('[data-rel]').forEach(e=>{const f=s.dataset.fecha;e.textContent=f===hoy?'hoy':f===ma?'mañana':'el '+new Date(f+'T12:00:00Z').toLocaleDateString('es-ES',{day:'numeric',month:'long',timeZone:'UTC'})}));
const el=secs.find(s=>s.dataset.fecha===hoy)||secs.at(-1);ver(el.dataset.fecha);
const tabs=document.querySelector('.tabs');if(tabs&&secs.length>1){tabs.hidden=false;secs.forEach(s=>{const b=document.createElement('button'),f=s.dataset.fecha;b.type='button';b.textContent=f===hoy?'Hoy':f===ma?'Mañana':f;b.setAttribute('aria-pressed',f===el.dataset.fecha);b.onclick=()=>{ver(f);tabs.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))};tabs.append(b)})}})()`;

export function layout(ctx, { title, desc, path, canonical, crumbs = [], body, ld = [], noindex = false, home = false }) {
  const url = ctx.site + (canonical ?? path);
  const list = [['Inicio', '/'], ...crumbs];
  const bc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: ctx.site + p })) };
  const all = [...(home ? [{ '@context': 'https://schema.org', '@type': 'WebSite', name: NOMBRE, url: ctx.site + '/', inLanguage: 'es' }] : []), bc, ...ld];
  const t = titulo(title);
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">${noindex ? '<meta name="robots" content="noindex">' : ''}${home && ctx.gsc ? `<meta name="google-site-verification" content="${esc(ctx.gsc)}">` : ''}
<meta property="og:type" content="website"><meta property="og:locale" content="es_ES"><meta property="og:site_name" content="${NOMBRE}"><meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}">
<meta name="theme-color" content="#059669"><link rel="icon" href="data:,">
<link rel="alternate" type="application/rss+xml" title="${NOMBRE}" href="/rss.xml">
<link rel="stylesheet" href="/assets/style.css">${ctx.adsense ? `\n<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(ctx.adsense)}" crossorigin="anonymous"></script>` : ''}
${all.map(jsonLd).join('\n')}
</head><body>
<a class="skip" href="#main">Saltar al contenido</a>
<header class="top"><div class="wrap bar"><a class="brand" href="/">${LOGO}${NOMBRE}</a><details class="menu"><summary aria-label="Menú"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></summary><nav class="links" aria-label="Principal"><a href="/">Hoy</a><a href="/manana/">Mañana</a><a href="/cuanto-cuesta/">¿Cuánto cuesta?</a><a href="/precio-luz/">Histórico</a>${ctx.canal ? `<a class="btn" href="${esc(ctx.canal)}" rel="noopener">Telegram</a>` : ''}</nav></details></div></header>
<main id="main" class="wrap">${body}</main>
<footer class="foot"><div class="wrap"><div class="fcols"><div><h3>Datos</h3><p>Fuente: <a href="${OMIE}" rel="noopener">OMIE</a>, precios del mercado diario (sin alterar). Medias horarias y estimaciones: cálculo propio. Actualizado: ${esc(ctx.actualizado)}</p></div><div><h3>Web</h3><ul><li><a href="/">Hoy</a></li><li><a href="/precio-luz/">Histórico</a></li><li><a href="/cuanto-cuesta/">Aparatos</a></li><li><a href="/rss.xml">RSS</a></li></ul></div><div><h3>Legal</h3><ul>${LEGAL.map(([s, n]) => `<li><a href="/${s}/">${n}</a></li>`).join('')}</ul></div><div><h3>Más</h3><ul><li><a href="https://comparator3000.netlify.app" rel="noopener">Compara tarifas de luz</a></li><li><a href="${RADAR}" rel="noopener">Ayudas para eficiencia energética</a></li></ul></div></div>${ctx.tag ? `<p class="small">${AFIL}</p>` : ''}</div></footer>
<script>${JS}</script>
</body></html>`;
}

// Gráfico SVG de barras: verde/ámbar/rojo por tercil; admite negativos (por debajo de la línea base).
export function chart(m) {
  const { p, horas } = m, W = 720, H = 260, T = 12, B = 26, L = 8, plot = H - T - B, bw = (W - L) / p.length;
  const lo = Math.min(0, ...p), hi = Math.max(0, ...p), y = (v) => T + ((hi - v) / (hi - lo || 1)) * plot, y0 = y(0);
  const ord = [...p].sort((a, b) => a - b), t1 = ord[Math.floor(p.length / 3)], t2 = ord[Math.floor((2 * p.length) / 3)];
  const bars = p.map((x, i) => `<rect class="${x < t1 ? 'b-lo' : x < t2 ? 'b-mid' : 'b-hi'}" data-ms="${horas[i].ms}" x="${(L + i * bw + 1.5).toFixed(1)}" y="${Math.min(y(x), y0).toFixed(1)}" width="${(bw - 3).toFixed(1)}" height="${Math.max(2, Math.abs(y(x) - y0)).toFixed(1)}" rx="4"><title>${esc(etq(horas[i]))}: ${kwh(x)} €/kWh</title></rect>`).join('');
  const lab = horas.map((h, i) => (i % 3 === 0 ? `<text class="tx" x="${(L + i * bw + bw / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle">${h.lab}</text>` : '')).join('');
  const r = resumen(p);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Precio por horas, de ${kwh(r.min)} a ${kwh(r.max)} €/kWh. Verde: horas baratas; rojo: caras."><line class="axis" x1="0" x2="${W}" y1="${y0.toFixed(1)}" y2="${y0.toFixed(1)}"/><text class="tx" x="${L}" y="10">${kwh(hi)}</text>${lo < 0 ? `<text class="tx" x="${L}" y="${H - B - 2}">${kwh(lo)}</text>` : ''}${bars}${lab}</svg><p class="leg"><span><i class="dot" style="background:var(--lo)"></i>barata</span><span><i class="dot" style="background:var(--mid)"></i>media</span><span><i class="dot" style="background:var(--hi)"></i>cara</span><span>€/kWh por hora</span></p>`;
}

const badge = (per) => `<span class="badge ${per.toLowerCase()}">${PERIODO_NOMBRE[per]} ${per}</span>`;
const FICHAS = ['lavadora', 'lavavajillas', 'secadora', 'termo-electrico', 'coche-electrico', 'plancha', 'horno', 'aire-acondicionado'];
export const nHoras = (a) => Math.min(8, Math.max(1, Math.ceil(a.min / 60)));

export function comoLoCalculamos(f) {
  const v = valores(f), anio = f.slice(0, 4);
  const filas = v ? ['P1', 'P2', 'P3'].map((k) => `<tr><td data-l="Periodo">${PERIODO_NOMBRE[k]} (${k})</td><td data-l="Peaje">${kwh(v.peaje[k])}</td><td data-l="Cargo">${kwh(v.cargo[k])}</td></tr>`).join('') : '';
  return `<section id="como"><h2>¿Cómo lo calculamos?</h2>
<p>El precio mayorista por sí solo ordena mal las horas para un consumidor de PVPC, porque los peajes y cargos de la tarifa 2.0TD cambian según el periodo. Por eso estimamos el <strong>término de energía variable</strong> de cada hora:</p>
<p class="panel"><strong>estimación (€/kWh) = peso del mercado diario × precio OMIE (€/kWh) + peaje del periodo + cargo del periodo</strong></p>
<ol><li><strong>Precio OMIE:</strong> precio marginal del mercado diario, zona España, tal como lo publica OMIE (€/MWh por periodo). La media horaria es cálculo propio: media de los periodos de cada hora (4 cuartos de hora desde el 1-10-2025).</li>
<li><strong>Periodos 2.0TD:</strong> Punta P1: laborables de 10 a 14 y de 18 a 22 h. Llano P2: laborables de 8 a 10, de 14 a 18 y de 22 a 24 h. Valle P3: de 0 a 8 h, fines de semana y festivos nacionales.</li>
${v ? `<li><strong>Valores ${anio}</strong> en €/kWh, con un peso del mercado diario del ${Math.round(v.pesoDiario * 100)} % (el ${Math.round((1 - v.pesoDiario) * 100)} % restante son futuros y no varía por hora):</li></ol>
<table class="rs"><thead><tr><th>Periodo</th><th>Peaje</th><th>Cargo</th></tr></thead><tbody>${filas}</tbody></table>
<p class="small">${v.refs.map(([n, t, id]) => `${esc(n)}: ${esc(t)}, <a href="https://www.boe.es/diario_boe/txt.php?id=${id}" rel="noopener">${id}</a>`).join('. ')}.</p>` : `<li>No tenemos aún los peajes y cargos de ${anio}: este día se ordena solo con el precio mayorista OMIE.</li></ol>`}
<p class="aviso"><strong>No es el PVPC oficial.</strong> Es una estimación para ordenar las horas: no incluye la parte de futuros, los ajustes, el término de potencia, el impuesto eléctrico ni el IVA. Tu factura real puede diferir.</p></section>`;
}

function dia96(m) {
  const { dia } = m, k = 60 / dia.minutos;
  const filas = dia.eurMWh.map((v, i) => `<tr><td data-l="Inicio">${esc(horaLocal(dia.inicio + i * dia.minutos * 6e4))}</td><td data-l="€/MWh">${mwh(v)}</td></tr>`).join('');
  return `<table class="rs" style="margin-top:12px"><thead><tr><th>Inicio ${k === 4 ? '(cuarto de hora)' : '(hora)'}</th><th>€/MWh</th></tr></thead><tbody>${filas}</tbody></table><p class="small">Descargado de OMIE: ${esc(dia.descargado.replace('T', ' ').slice(0, 16))} UTC.</p>`;
}

// Cuerpo de un día. rel: 'hoy' | 'mañana' | null (fecha). h: nivel del titular.
export function diaBody(ctx, m, { rel, h = 1, bloques = true } = {}) {
  const { f, p, horas, est } = m, r = resumen(p), hm = horas[r.minH], hM = horas[r.maxH];
  const orden = p.map((x, i) => i).sort((a, b) => p[a] - p[b] || a - b);
  const tipo = est ? 'PVPC, estimación' : 'precio mayorista';
  const relTxt = rel ? `<span data-rel>${rel}</span>` : `el ${esc(fechaLarga(f))}`;
  const mediaMw = horas.reduce((a, x) => a + x.mwh, 0) / horas.length;
  const rank = orden.map((i, k) => `<li data-ms="${horas[i].ms}"><span class="n">${k + 1}</span><span class="h">${esc(rangoHora(horas[i]))}${horas[i].dup ? ' (2.ª)' : ''}${badge(horas[i].per)}${k === 0 ? '<span class="badge best">Más barata</span>' : ''}</span><span class="v">${kwh(p[i])} €/kWh${est ? '<small>estimación</small>' : ''}</span><span class="o">OMIE ${mwh(horas[i].mwh)} €/MWh</span></li>`).join('');
  const fichas = FICHAS.map((s) => APARATOS.find((a) => a.slug === s)).map((a) => {
    const n = nHoras(a), w = ventana(p, n), ah = kwhUso(a) * w.ahorro;
    return `<li><a class="card" href="/cuanto-cuesta/${a.slug}/"><h3>${esc(a.t)}</h3><span class="w">${esc(rangoHora(horas[w.h], n))}</span><p class="small" style="margin:4px 0 0">${ah >= 0.005 ? `Ahorras unos ${eur(ah)} por ${esc(a.u || 'uso')} frente a la franja media` : 'La hora apenas cambia el coste'}</p></a></li>`;
  }).join('');
  return `<section class="hero"><p class="eyebrow">${rel ? `<span data-rel>${rel}</span> · ` : ''}${esc(fechaLarga(f))}</p><h${h} class="h">Hora más barata ${relTxt} (${tipo}): <span class="big">${esc(rangoHora(hm))}${hm.dup ? ' (2.ª)' : ''}</span></h${h}>
<p class="sub">${kwh(r.min)} €/kWh${est ? ' (estimación PVPC 2.0TD, término de energía variable)' : ' (precio mayorista medio de la hora)'}. Precio mayorista OMIE a esa hora: ${mwh(hm.mwh)} €/MWh. ${horas.length !== 24 ? `Este día tiene ${horas.length} horas por el cambio de hora.` : ''}</p>
<div class="btns"><a class="btn" href="#ranking-${f}">Ver el ranking de horas</a>${ctx.canal ? `<a class="btn sec" href="${esc(ctx.canal)}" rel="noopener">Recíbelo en Telegram</a>` : ''}</div></section>
<div class="cards"><div class="card lo"><span class="lab">Hora más barata</span><span class="num">${esc(horaLocal(hm.ms))}</span>${kwh(r.min)} €/kWh · ${badge(hm.per)}</div><div class="card hi"><span class="lab">Hora más cara</span><span class="num">${esc(horaLocal(hM.ms))}</span>${kwh(r.max)} €/kWh · ${badge(hM.per)}</div><div class="card"><span class="lab">Media del día</span><span class="num">${kwh(r.avg)}<small> €/kWh</small></span>OMIE medio: ${mwh(mediaMw)} €/MWh</div></div>
<div class="panel">${chart(m)}</div>
${bloques ? adSlot(ctx) : ''}
<h2 id="ranking-${f}">${est ? 'Mejores horas para PVPC / tarifa por periodos (estimación)' : 'Mejores horas (precio mayorista)'}</h2>
<p class="small">De la más barata a la más cara. El badge indica el periodo tarifario 2.0TD de cada hora.</p><ol class="rank">${rank}</ol>
<h2>Precio mayorista OMIE exacto</h2>
<p>Precios marginales del mercado diario (zona España) en €/MWh, sin alterar. Media del día: <strong>${mwh(mediaMw)} €/MWh</strong>. La media horaria que usamos es cálculo propio.</p>
<details class="faq"><summary>Ver los ${m.dia.eurMWh.length} periodos publicados por OMIE (€/MWh)</summary>${dia96(m)}</details>
<h2>Mejores franjas para tus aparatos</h2><ul class="fichas">${fichas}</ul><p class="small">Ahorro frente al precio medio de todas las franjas posibles del día, con la potencia típica de cada aparato. Orientativo.</p>`;
}

const dataset = (m, name, desc) => ({ '@context': 'https://schema.org', '@type': 'Dataset', name, description: desc, inLanguage: 'es', temporalCoverage: m.f, creator: { '@type': 'Organization', name: 'OMI-Polo Español, S.A. (OMIE)' }, isBasedOn: m.dia.url, citation: 'Fuente: OMIE, precios del mercado diario (sin alterar)' });
const descDia = (m, cuando) => { const r = resumen(m.p); return `Precio de la luz ${cuando}: hora más barata ${rangoHora(m.horas[r.minH])} (${kwh(r.min)} €/kWh, ${m.est ? 'estimación PVPC' : 'mayorista'}), más cara ${horaLocal(m.horas[r.maxH].ms)}. Fuente OMIE.`; };
const fechaCorta = (f) => `${+f.slice(8)} de ${mesNombre(f.slice(0, 7))}`;

// Portada: hoy y mañana renderizados; el JS inline elige según la fecha de Madrid. Sin JS se ven ambos.
export function portada(ctx, mHoy, mManana) {
  const dias = [mHoy, mManana].filter(Boolean);
  const secs = dias.map((m, i) => `<section class="dia" data-fecha="${m.f}" id="${i ? 'manana' : 'hoy'}">${diaBody(ctx, m, { rel: m.f === ctx.hoy ? 'hoy' : 'mañana', h: 2, bloques: i === 0 })}</section>`).join('');
  const r = resumen(mHoy.p);
  return layout(ctx, {
    title: 'Precio de la luz hoy y mañana por horas', path: '/', home: true,
    desc: `Hora más barata de la luz ${mHoy.est ? '(PVPC, estimación)' : '(mayorista)'}: ${rangoHora(mHoy.horas[r.minH])}. Precios por horas con datos de OMIE, ranking por periodos 2.0TD y mejores franjas para tus aparatos.`,
    ld: [dataset(mHoy, 'Precio de la luz por horas', descDia(mHoy, 'de hoy'))],
    body: `<h1 class="sr">Precio de la luz hoy y mañana por horas</h1><nav class="tabs" aria-label="Día" hidden></nav>${secs}${mManana ? '' : '<p class="aviso">El precio de mañana se publica hacia las 13:00–14:00 (OMIE).</p>'}${comoLoCalculamos(mHoy.f)}${amazonBlock(ctx)}
<h2>¿Cuánto cuesta usar…?</h2><ul class="chips">${APARATOS.slice(0, 10).map((a) => `<li><a href="/cuanto-cuesta/${a.slug}/">${esc(a.t)}</a></li>`).join('')}<li><a href="/cuanto-cuesta/">Ver todos</a></li></ul>`,
  });
}

export function diaPage(ctx, m, { path, kind, nav = '', canonical }) {
  const fl = fechaLarga(m.f);
  const t = kind === 'manana' ? `Precio de la luz mañana, ${fechaCorta(m.f)}` : `Precio de la luz el ${fechaCorta(m.f)}`;
  const body = `${diaBody(ctx, m, { rel: kind === 'manana' ? 'mañana' : null })}${nav}${comoLoCalculamos(m.f)}${amazonBlock(ctx)}`;
  return layout(ctx, { title: t, desc: descDia(m, kind === 'manana' ? `de mañana, ${fl}` : `el ${fl}`), path, canonical, ld: [dataset(m, `${t}, por horas`, descDia(m, `el ${fl}`))], crumbs: kind === 'manana' ? [['Mañana', path]] : [['Histórico', '/precio-luz/'], [m.f, path]], body });
}

export const mananaVacia = (ctx, f) => layout(ctx, {
  title: 'Precio de la luz mañana por horas', path: '/manana/', crumbs: [['Mañana', '/manana/']],
  desc: `Precio de la luz de mañana, ${fechaLarga(f)}, por horas. OMIE lo publica hacia las 13:00–14:00.`,
  body: `<h1>Precio de la luz mañana, ${esc(fechaLarga(f))}</h1><p class="lead">OMIE lo publica hacia las 13:00–14:00.</p>${ctx.canal ? `<p><a class="btn" href="${esc(ctx.canal)}" rel="noopener">Recíbelo en Telegram</a></p>` : ''}<p>Mientras tanto, mira el <a href="/">precio de hoy</a>.</p>`,
});

export function mesPage(ctx, mes, dias) { // dias: [[f, modelo]]
  const med = (m) => m.horas.reduce((a, x) => a + x.mwh, 0) / m.horas.length;
  const filas = dias.map(([f, m]) => { const w = m.horas.map((x) => x.mwh); return `<tr><td data-l="Día"><a href="/precio-luz/${f}/">${+f.slice(8)} ${esc(fechaLarga(f).split(' ')[0])}</a></td><td data-l="Media">${mwh(med(m))}</td><td data-l="Mín.">${mwh(Math.min(...w))}</td><td data-l="Máx.">${mwh(Math.max(...w))}</td></tr>`; }).join('');
  const total = dias.reduce((a, [, m]) => a + med(m), 0) / dias.length;
  const t = `Precio de la luz en ${mesNombre(mes)}`;
  return layout(ctx, {
    title: t, path: `/precio-luz/${mes}/`, crumbs: [['Histórico', '/precio-luz/'], [mes, `/precio-luz/${mes}/`]],
    desc: `Precio mayorista medio de la luz en ${mesNombre(mes)}: ${mwh(total)} €/MWh. Media, mínimo y máximo de cada día (OMIE).`,
    body: `<h1 style="font-size:clamp(2rem,4vw,2.5rem)">${esc(t)}: media diaria</h1><p class="lead">Media del mes: <strong>${mwh(total)} €/MWh</strong> de precio mayorista OMIE (${dias.length} días). Medias: cálculo propio.</p><table class="rs"><thead><tr><th>Día</th><th>Media €/MWh</th><th>Mín.</th><th>Máx.</th></tr></thead><tbody>${filas}</tbody></table>`,
  });
}

export const historicoPage = (ctx, meses) => layout(ctx, {
  title: 'Histórico del precio de la luz por días y meses', path: '/precio-luz/', crumbs: [['Histórico', '/precio-luz/']],
  desc: 'Histórico del precio de la luz en España: una página por día con precios por horas (OMIE) y medias diarias de cada mes.',
  body: `<h1 style="font-size:clamp(2rem,4vw,2.5rem)">Histórico del precio de la luz</h1><p class="lead">Cada día tiene su página con los precios hora a hora. Elige un mes:</p><ul class="chips">${meses.map((m) => `<li><a href="/precio-luz/${m}/">${esc(mesNombre(m))}</a></li>`).join('')}</ul>`,
});

export const cuantoIndex = (ctx) => layout(ctx, {
  title: '¿Cuánto cuesta usar cada electrodoméstico?', path: '/cuanto-cuesta/', crumbs: [['¿Cuánto cuesta?', '/cuanto-cuesta/']],
  desc: `Cuánto cuesta usar ${APARATOS.length} aparatos (freidora, radiador, lavadora, coche eléctrico…) y a qué hora conviene ponerlos, con los precios de hoy.`,
  body: `<h1 style="font-size:clamp(2rem,4vw,2.5rem)">¿Cuánto cuesta usar cada aparato?</h1><p class="lead">Calculado con el precio de la luz de hoy. Elige un aparato:</p><ul class="chips">${APARATOS.map((a) => `<li><a href="/cuanto-cuesta/${a.slug}/">${esc(a.t)}</a></li>`).join('')}</ul>${amazonBlock(ctx)}`,
});

export function aparatoPage(ctx, a, m) {
  const { p, horas, est } = m, k = kwhUso(a), u = a.u || 'uso', n = nHoras(a), w = ventana(p, n);
  const rg = (i) => rangoHora(horas[i], n);
  let peorI = 0, bv = -Infinity;
  for (let i = 0; i + n <= p.length; i++) { const v = p.slice(i, i + n).reduce((x, y) => x + y, 0) / n; if (v > bv) { bv = v; peorI = i; } }
  const ah = k * w.ahorro, base = est ? 'estimación PVPC del término de energía variable' : 'precio mayorista';
  const h1 = `¿Cuánto cuesta usar ${a.n}?`, fh = fechaLarga(m.f);
  const filas = `<tr><td data-l="Franja">Mejor franja de ${n} h (${esc(rg(w.h))})</td><td data-l="Coste">${eur(k * w.avg)}</td></tr><tr><td data-l="Franja">Franja media del día</td><td data-l="Coste">${eur(k * w.media)}</td></tr><tr><td data-l="Franja">Peor franja (${esc(rg(peorI))})</td><td data-l="Coste">${eur(k * w.peor)}</td></tr>`;
  const desc = `Coste de usar ${a.n} con los precios de hoy: ${eur(k * w.avg)} por ${u} en la mejor franja (${rg(w.h)}) frente a ${eur(k * w.media)} de media.`;
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: h1, acceptedAnswer: { '@type': 'Answer', text: desc } }] };
  return layout(ctx, {
    title: `Cuánto cuesta usar ${a.t.toLowerCase()}`, desc, path: `/cuanto-cuesta/${a.slug}/`, ld: [ld], crumbs: [['¿Cuánto cuesta?', '/cuanto-cuesta/'], [a.t, `/cuanto-cuesta/${a.slug}/`]],
    body: `<h1 style="font-size:clamp(2rem,4vw,2.5rem)">${esc(h1)}</h1><p class="lead">Con los precios de ${esc(fh)}. Potencia típica: <strong>${a.w.toLocaleString('es-ES')} W</strong> · duración: <strong>${a.min >= 120 ? `${(a.min / 60).toLocaleString('es-ES', { maximumFractionDigits: 1 })} h` : `${a.min} min`}</strong> · consumo: <strong>${kwh(k)} kWh</strong> por ${esc(u)}.</p>
<table class="rs"><thead><tr><th>Coste por ${esc(u)}</th><th>Importe</th></tr></thead><tbody>${filas}</tbody></table>
<p>${ah >= 0.005 ? `Poner ${esc(a.n)} en su mejor franja ahorra unos <strong>${eur(ah)}</strong> por ${esc(u)} frente a la franja media del día${ah * a.mes >= 0.01 ? `, unos ${eur(ah * a.mes)} al mes con ${a.mes} usos` : ''}.` : 'Hoy la hora apenas cambia el coste de este aparato.'}</p>
<p class="aviso">Cálculo con ${base} y la potencia típica del aparato (IDAE, OCU, etiquetas energéticas). No incluye la parte de futuros del PVPC, el término de potencia ni impuestos: sirve para comparar horas, no como importe de tu factura.</p>
<h2>Consejos</h2><ul>${a.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>${adSlot(ctx)}${amazonBlock(ctx)}
<p><a href="/">Ver el precio de la luz de hoy hora a hora</a> · <a href="/cuanto-cuesta/">Otros aparatos</a></p>`,
  });
}

export function legales(ctx) {
  const o = ctx.owner, mon = ctx.tag || ctx.adsense;
  const titular = o ? `<h2>Titular</h2><p>${esc(o.name)} · NIF ${esc(o.nif)} · <a href="mailto:${esc(o.email)}">${esc(o.email)}</a></p>` : '';
  return {
    afiliacion: ['Afiliación', 'Cómo se financia esta web y qué enlaces de afiliado contiene.', ctx.tag ? `<p>Esta web es gratuita. Algunos enlaces a Amazon.es son enlaces de afiliado: si compras tras pulsarlos puedo recibir una comisión, sin coste adicional para ti. No muestro precios de Amazon, solo enlaces de búsqueda.</p><p>${AFIL}</p><p>Los enlaces llevan <code>rel="sponsored"</code> y nunca influyen en los cálculos de precio de la luz.</p>` : '<p>Esta web es gratuita y ahora mismo no incluye enlaces de afiliado.</p>'],
    'aviso-legal': ['Aviso legal', 'Información legal, fuente de los datos y limitación de responsabilidad.', `${titular}<p>${NOMBRE} es un servicio informativo independiente, sin relación con OMIE, Red Eléctrica ni ninguna comercializadora.</p><h2>Fuente de los datos</h2><p>Fuente: <a href="${OMIE}" rel="noopener">OMIE</a>, precios del mercado diario (sin alterar). Medias horarias y estimaciones: cálculo propio. Los precios marginales de la zona España se reproducen íntegramente, sin modificar su contenido original, y se cita la fuente conforme al <a href="${OMIE}/es/aviso-legal" rel="noopener">aviso legal de OMIE</a>. Las medias horarias, los rankings y la estimación PVPC son cálculos propios y no son información de OMIE.</p><h2>Responsabilidad</h2><p>Los precios y costes son orientativos y pueden contener errores o retrasos. La estimación PVPC no es el PVPC oficial: tu factura depende de tu tarifa, impuestos, peajes, potencia contratada y de la parte de futuros. No constituye asesoramiento.${o ? '' : ' Contacto: a través del canal de Telegram.'}</p>`],
    privacidad: ['Política de privacidad', 'Qué datos trata esta web.', `<p>Esta web no tiene formularios, cuentas ni analítica propia. El alojamiento (Cloudflare Pages) puede registrar datos técnicos de conexión, como cualquier servidor web.</p><p>Si sigues el canal de Telegram, Telegram trata tus datos según su política.${ctx.tag ? ' Si pulsas un enlace a Amazon, Amazon aplica su política de privacidad y cookies.' : ''}${ctx.adsense ? ' La publicidad la sirve Google AdSense, que puede tratar datos de tu navegador (identificadores, cookies) para mostrar anuncios; consulta la <a href="https://policies.google.com/technologies/ads?hl=es" rel="noopener">política de Google</a>.' : ''}</p>${o ? `<p>Responsable: ${esc(o.name)}, <a href="mailto:${esc(o.email)}">${esc(o.email)}</a>.</p>` : ''}`],
    cookies: ['Política de cookies', 'Qué cookies usa esta web.', mon ? `<p>Esta web no usa cookies propias.${ctx.adsense ? ' Google AdSense y sus socios pueden usar cookies o identificadores similares para mostrar y medir anuncios; puedes gestionarlas en tu navegador o en <a href="https://adssettings.google.com" rel="noopener">adssettings.google.com</a>.' : ''}${ctx.tag ? ' Amazon puede instalar cookies al visitar sus páginas tras pulsar un enlace.' : ''}</p>` : '<p>Esta web no usa cookies propias ni de terceros, ni fuentes ni scripts externos. Por eso no hay banner de cookies. Los sitios a los que enlazamos (Telegram) tienen sus propias políticas.</p>'],
  };
}
export const LEGAL_SLUGS = LEGAL.map(([s]) => s);
export const legalPage = (ctx, name) => { const [h1, desc, html] = legales(ctx)[name]; return layout(ctx, { title: h1, desc, path: `/${name}/`, crumbs: [[h1, `/${name}/`]], body: `<article class="legal"><h1 style="font-size:clamp(2rem,4vw,2.5rem)">${h1}</h1>${html}</article>` }); };
export const notFoundPage = (ctx) => layout(ctx, { title: 'Página no encontrada', desc: 'La página que buscas no existe.', path: '/404.html', noindex: true, body: '<h1>Página no encontrada</h1><p>Prueba desde la <a href="/">portada</a>.</p>' });
