# Deploy de monumento-web

Guía para publicar el frontend en Cloudflare Workers. Complementa
[`README.md`](README.md) (superficies de la app y comandos de desarrollo). El
proyecto usa [`vinext`](https://github.com/cloudflare/vinext) — un reemplazo
directo del CLI de Next.js que corre sobre Vite y sabe desplegar a Cloudflare
Workers sin configuración adicional — y ya trae `wrangler` como dependencia de
desarrollo.

## Qué necesita el proceso

- Una cuenta de [Cloudflare](https://dash.cloudflare.com/sign-up) (el plan
  gratuito alcanza para este proyecto).
- La API (`monumento-api`) ya desplegada y accesible por HTTPS — ver
  [`../monumento-api/DEPLOY.md`](../monumento-api/DEPLOY.md). El frontend
  necesita esa URL *antes* de buildear.

## Variables de entorno: se aplican en el build, no en runtime

`NEXT_PUBLIC_API_URL` (la única variable de [`.env.example`](.env.example)) es
pública y se **inlinea en el bundle durante el build**, como cualquier
variable `NEXT_PUBLIC_*` de Next.js. Esto tiene una consecuencia práctica: no
alcanza con configurarla en el dashboard de Cloudflare después del deploy —
hay que definirla antes de correr el build/deploy, y volver a desplegar cada
vez que cambie la URL de la API.

```bash
cp .env.example .env.production.local
# editar .env.production.local:
# NEXT_PUBLIC_API_URL="https://<tu-api>.onrender.com/api"
```

Si no se configura nada, el adaptador [`app/lib/api.ts`](app/lib/api.ts) cae
en los datos de demostración de [`app/lib/demo-data.ts`](app/lib/demo-data.ts)
y la interfaz muestra "Modo demostración" en vez de "API en vivo" — la app
sigue siendo navegable, pero no habla con ningún backend real.

## Autenticación con Cloudflare

Interactivo (uso local):

```bash
npx wrangler login
```

Abre el navegador y guarda las credenciales localmente. Para CI/CD, en cambio,
usar un token sin interacción:

1. Cloudflare dashboard → **My Profile → API Tokens → Create Token**, con la
   plantilla **"Edit Cloudflare Workers"**.
2. Exportarlo como `CLOUDFLARE_API_TOKEN` (y `CLOUDFLARE_ACCOUNT_ID` si la
   cuenta tiene más de un account ID). `wrangler` los detecta automáticamente
   sin pasar por el login interactivo.

## Deploy

```bash
npm ci
npx vinext deploy
```

`vinext deploy` hace todo en un paso: detecta el router de Next.js usado,
genera `wrangler.jsonc` si todavía no existe (este repo ya trae
`worker/index.ts` y `vite.config.ts` propios, así que solo completa lo que
falta), builda con Vite y publica con `wrangler`. La primera vez conviene
revisar el `wrangler.jsonc` generado antes de confirmar deploys siguientes.

El resultado por defecto es una URL del tipo
`https://monumento-web.<tu-subdominio>.workers.dev`.

Comandos útiles:

```bash
npx vinext deploy --dry-run     # genera los archivos de config sin buildear ni publicar
npx vinext deploy --preview     # publica en un entorno de preview, no en producción
npx vinext deploy --skip-build  # reusa dist/ existente (build ya corrido aparte)
```

## Dominio propio (opcional)

Cloudflare dashboard → **Workers & Pages → monumento-web → Settings →
Domains & Routes**, y agregar el dominio o subdominio deseado (requiere que
esa zona ya esté en la cuenta de Cloudflare). También puede declararse en
`wrangler.jsonc` bajo `routes` y volver a correr `vinext deploy`.

## CI/CD

Job de referencia, paralelo al job `web` de
[`../.github/workflows/quality.yml`](../.github/workflows/quality.yml), que
solo despliega si el push es a `main` y el lint/test del frontend pasaron:

```yaml
deploy-web:
  needs: web
  runs-on: ubuntu-latest
  if: github.ref == 'refs/heads/main'
  defaults:
    run:
      working-directory: monumento-web
  env:
    NEXT_PUBLIC_API_URL: https://<tu-api>.onrender.com/api
    CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
  steps:
    - uses: actions/checkout@v4
    - uses: actions/setup-node@v4
      with:
        node-version: 22
        cache: npm
        cache-dependency-path: monumento-web/package-lock.json
    - run: npm ci
    - run: npx vinext deploy
```

## Verificar el deploy

1. Abrir la URL publicada y confirmar que la interfaz muestra **"API en
   vivo"** (no "Modo demostración") — es la señal de que
   `NEXT_PUBLIC_API_URL` quedó bien inlineada en el build.
2. Reservar/consultar la agenda pública y confirmar que los datos coinciden
   con lo que devuelve la API directamente (`curl` a
   `GET /api/excursiones`), no con los fixtures de `demo-data.ts`.
3. En la API, confirmar que `CORS_ORIGIN` es exactamente el origin publicado
   (incluyendo el dominio de `workers.dev` si todavía no hay dominio propio) —
   ver [`../monumento-api/DEPLOY.md`](../monumento-api/DEPLOY.md).

## Sobre la demo publicada del curso

`INTEGRACION-TP.md` enlaza una versión ya publicada
([Monumento Vivo](https://monumento-vivo-tp.fedliskov.chatgpt.site)) que
corre en modo demostración porque no tiene una API pública configurada. Esa
instancia se generó con una herramienta de hosting distinta a la de esta guía
(quedan restos en `.openai/hosting.json`, que no hace falta tocar ni
reproducir); no es el camino a seguir para desplegar tu propia copia. Los
pasos de esta guía despliegan una instancia propia e independiente en tu
cuenta de Cloudflare.

## Rollback

```bash
npx wrangler deployments list
npx wrangler rollback [deployment-id]
```

Igual que con la API, si el deploy es automático desde `main`, preferir
revertir el commit y dejar que el pipeline vuelva a desplegar por sobre un
rollback manual del Worker.
