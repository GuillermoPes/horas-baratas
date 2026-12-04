# Horas Baratas: guía del dueño

Web: https://horasbaratas-82e.pages.dev · Código y datos: https://github.com/GuillermoPes/horas-baratas · Canal: https://t.me/preciodelaluzmanana

## Fuente de datos: OMIE
- Precios marginales del mercado diario, zona España: `https://www.omie.es/es/file-download?parents=marginalpdbc&filename=marginalpdbc_AAAAMMDD.1`. OMIE publica el día siguiente hacia las 13-14 h. Algunos días solo existe `.2` o `.3` (el fetch prueba de `.1` a `.4`).
- Formato: `año;mes;día;periodo;precio Portugal;precio España` en €/MWh. Desde el 1-10-2025 hay 96 periodos de 15 min (92 y 100 en los cambios de hora); antes, 24 por hora. Se usa la columna de España y se valida el recuento.
- `data/AAAA-MM-DD.json` guarda los valores originales (`eurMWh`), la fuente, la URL y la hora de descarga. Las medias horarias y la estimación PVPC se calculan al construir la web y se etiquetan como cálculo propio.
- Licencia: el aviso legal de OMIE permite usar la información «libremente, siempre que se respete íntegramente su contenido original» y citar la fuente. Cada página lleva: «Fuente: OMIE, precios del mercado diario (sin alterar). Medias horarias y estimaciones: cálculo propio. Actualizado: …».
- Pedir a OMIE confirmación explícita del uso comercial es opcional (borrador abajo).

## Qué hace solo (workflow `daily`, cron en UTC)
- **~13:37-15:37 Madrid** (12:37 y 13:37 UTC): tests, descarga de OMIE, build, deploy en Cloudflare Pages, mensaje de Telegram (una sola vez por día; `post.mjs` publica el siguiente día no publicado y nunca duplica), IndexNow y commit de `data/`.
- **~16:37-17:37**: reintento por si OMIE se retrasó.
- **~00:07**: regenera la web (el cron de 23:07 es inofensivo). Aun así, la portada incluye hoy y mañana y un JS elige según la fecha en Madrid, así que no queda desfasada si el cron falla.
- Lanzar a mano: `gh workflow run daily.yml --repo GuillermoPes/horas-baratas` (añade `-f skip_post=true` para NO publicar en Telegram).

## Valores que hay que actualizar cada enero
`src/pvpc.mjs` (tabla `PVPC`, comentario `// ponytail: valores 2026, actualizar cada enero`):
1. Peajes 2.0TD (€/kWh): resolución de la CNMC publicada en el BOE a finales de diciembre. 2026: BOE-A-2025-26348.
2. Cargos del sistema (segmento tarifario 1 = 2.0TD): orden ministerial de cargos. 2026: Orden TED/1524/2025, BOE-A-2025-26705.
3. Peso del mercado diario en el PVPC: RD 446/2023 (BOE-A-2023-14048). 2026: 45 % (55 % futuros). Para 2027 hay que revisar si cambia.
4. Festivos nacionales: están en `esFestivo` (`src/luz.mjs`); solo cambian si el Gobierno modifica el calendario.
Si el año en curso no tiene valores, el build lo avisa en voz alta (banner en el log y `::warning` en Actions) y la web muestra solo el precio mayorista OMIE (sin estimación PVPC) hasta que se añadan.

## Monetización (apagada por defecto)
Variable de Actions `MONETIZAR=true` para encenderla (`gh variable set MONETIZAR --body true --repo GuillermoPes/horas-baratas`). Si la monetización está activa y falta cualquiera de `OWNER_NAME`, `OWNER_NIF` u `OWNER_EMAIL`, **el build falla** (la LSSI exige identificar al titular). Esos tres, y los demás ajustes, son variables de Actions (`gh variable set NOMBRE --body valor`):
- `OWNER_NAME`, `OWNER_NIF`, `OWNER_EMAIL`: se muestran en el aviso legal.
- Amazon: secret `AMAZON_TAG` (ya existe). Con `MONETIZAR=true` aparece el bloque de 6 enlaces de búsqueda con el texto legal de afiliado.
- AdSense: variable `ADSENSE_CLIENT` (p. ej. `ca-pub-1234567890123456`) y opcionalmente `ADSENSE_SLOT`. Genera los huecos con altura reservada y `/ads.txt`. Antes de activarlo, configura en AdSense un mensaje de consentimiento (CMP certificada por Google): en la UE es obligatorio para anuncios personalizados. Las páginas de privacidad y cookies se adaptan solas.
- Search Console: variable `GSC_VERIFICATION` (el `content` de la metaetiqueta); se añade solo a la portada.

## Dónde ver ingresos
Amazon Afiliados (afiliados.amazon.es) > Informes; AdSense en adsense.google.com. Telegram: estadísticas del canal en la app.

## Costes
0 €: GitHub Actions (repo público), Cloudflare Pages y OMIE (descarga pública).

## Si falla un run
Mira la pestaña Actions. Lo habitual es que OMIE aún no haya publicado el día siguiente o esté caído: el fetch pide los últimos 3 días y mañana, así que se recupera solo en la siguiente ejecución. Un hueco antiguo se rellena con `node src/fetch.mjs AAAA-MM-DD` (desde esa fecha). Wrangler va fijado en `4.171.0`; actualízalo a mano en `daily.yml`. Si el error menciona el token de Cloudflare o de Telegram, renuévalo y actualiza el secret.

## Borrador de email a OMIE (opcional)
Para: info@omie.es (comprueba la dirección actual en omie.es/es/contacto)
Asunto: Consulta sobre uso de los precios del mercado diario en un sitio web con publicidad

> Hola,
> Soy [NOMBRE Y APELLIDOS / RAZÓN SOCIAL], con NIF [NIF], titular de [URL DE LA WEB]. La web muestra, hora a hora, los precios marginales del mercado diario (zona España) que OMIE publica en los ficheros `marginalpdbc`, sin alterarlos, y cita a OMIE como fuente en cada página, conforme al aviso legal de OMIE. Además calcula medias horarias y una estimación propia, claramente etiquetadas como cálculo propio.
> La web podrá incluir publicidad y enlaces de afiliación. ¿Podéis confirmarme que este uso, incluido el comercial, es compatible con las condiciones del aviso legal de OMIE, o indicarme qué condiciones adicionales aplican?
> Gracias. Un saludo,
> [NOMBRE] · [EMAIL] · [TELÉFONO OPCIONAL]
