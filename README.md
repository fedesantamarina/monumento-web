# Monumento Vivo — frontend del TP

Interfaz React 19 + TypeScript para recorrer el mismo dominio que construye la
API del curso. Funciona contra Express en `http://localhost:3000/api` y conserva
datos de demostración como fallback visual cuando la API no está disponible.
Para publicar esta interfaz en Cloudflare Workers, ver [`DEPLOY.md`](DEPLOY.md).

## Superficies

- agenda pública con cupos calculados desde reservas;
- panel del visitante con sus reservas;
- centro de operaciones para administración;
- gestión administrativa con altas, edición y bajas de excursiones, productos,
  proveedores, personal y espacios;
- caja y tienda para el rol cajero, con venta de productos, venta de entradas,
  apertura y cierre;
- registro de visitantes y reserva con cantidad configurable;
- login compartido con JWT y autorización resuelta por la API.

## Desarrollo

```bash
cp .env.example .env.local
npm install
npm run dev -- --port 5173
```

Para iniciar también PostgreSQL, Redis y Express, usar desde la carpeta `v2`:

```bash
./scripts/dev-integrado.sh
```

## Comandos

- `npm run dev -- --port 5173`: servidor de desarrollo;
- `npm run build`: build de producción;
- `npm test`: build más verificación del HTML generado;
- `npm run screenshots`: regenera las siete capturas del TP con la API activa.

## Contrato con la API

El adaptador [`app/lib/api.ts`](app/lib/api.ts) centraliza HTTP, token y
normalización de errores. Los tipos de pantalla viven en
[`app/types.ts`](app/types.ts); la composición visual y los estados por rol, en
[`app/monumento-app.tsx`](app/monumento-app.tsx).

La sesión educativa se persiste en `localStorage` bajo
`monumento-session` y el adaptador envía
`Authorization: Bearer <token>`. El rol del estado React sirve para decidir qué
panel presentar, pero no concede permisos: cada request protegida vuelve a
autenticarse y autorizarse en Express. Para una aplicación de mayor riesgo se
debería reemplazar `localStorage` por una estrategia que reduzca exposición
ante XSS.

La URL se configura con `NEXT_PUBLIC_API_URL`. Ningún secreto debe incluirse en
variables públicas del frontend.
