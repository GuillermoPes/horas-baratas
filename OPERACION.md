# Horas Baratas: guía del dueño

Web: https://horasbaratas-82e.pages.dev · Código y datos: https://github.com/GuillermoPes/horas-baratas · Canal: https://t.me/preciodelaluzmanana

## Qué hace solo (workflow `daily`, cron en UTC)
- **~20:37 hora de España** (cron 19:37 y 20:37 UTC, uno cubre horario de invierno y otro de verano): descarga de REData el precio PVPC de hoy y de mañana (se publica hacia las 20:15), reconstruye la web, la publica en Cloudflare Pages, envía el mensaje de mañana al canal de Telegram (una sola vez al día), avisa a IndexNow y guarda `data/` en git.
- **~00:07** (22:07 y 23:07 UTC): regenera la web para que "hoy" sea el día nuevo.
- Si REData aún no tiene los datos de mañana, la página `/manana/` dice "Se publica hacia las 20:15" y Telegram espera a la siguiente ejecución.
- Lanzar a mano: `gh workflow run daily.yml --repo GuillermoPes/horas-baratas`.

## Poner tu ID de afiliado de Amazon
1. `gh secret set AMAZON_TAG --repo GuillermoPes/horas-baratas` (pega tu tag, p. ej. `tuid-21`, y Enter).
2. `gh workflow run daily.yml --repo GuillermoPes/horas-baratas`
Los enlaces de Amazon pasan a llevar `&tag=` y el pie añade el texto legal de afiliado. Sin tag, la web funciona igual (enlaces sin comisión).

## Dónde ver ingresos
Amazon Afiliados (afiliados.amazon.es) > Informes. Telegram: estadísticas del canal en la propia app.

## Costes
0 €: GitHub Actions (repo público), Cloudflare Pages y la API REData (sin token ni cuota).

## Si falla un run
Mira la pestaña Actions. Lo habitual es que REData esté caído: se recupera solo en la siguiente ejecución (el fetch pide los últimos 3 días). Si el error menciona el token de Cloudflare o de Telegram, renuévalo y actualiza el secret.
