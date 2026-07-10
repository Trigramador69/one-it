# ONE — plataforma de reservas de mesas

Reserva de mesas/lounges para los boliches de ONE: mapa visual con
disponibilidad en vivo, checkout con hold de pago, códigos de RRPP con comisión,
y QRs para entradas/manillas/cortesías/fichas de consumo. **Un solo código para
todos los boliches** — cada boliche es data, no una copia del código.

## Empezar (para Vale y Diego)

Requisitos: **Node 22** (ver `.nvmrc`) y un proyecto de Supabase (todavía no
hace falta para levantar el scaffold; sí para las features con datos).

```bash
npm install
cp .env.example .env.local   # completar cuando tengamos las credenciales
npm run dev                  # http://localhost:3000
```

- `.env.local` está en `.gitignore` — **nunca** se commitean secretos reales.
- Sin `.env.local` completo, `npm run dev` levanta pero las partes que tocan la
  base o firman QRs fallarán al validar el entorno. Es lo esperado en el
  scaffold: todavía no hay features conectadas a datos.

## Comandos

```bash
npm run dev          # servidor de desarrollo
npm run build        # build de producción
npm run lint         # eslint + type-check (tsc --noEmit)
npm run test         # unit tests (vitest)
npm run db:generate  # genera migración de Drizzle desde src/db/schema.ts
npm run db:push      # aplica el schema a Supabase (dev)
npm run db:studio    # Drizzle Studio
```

## Estructura

```
src/
  app/
    [venueSlug]/              # todo lo de un boliche, resuelto por slug
      layout.tsx             # inyecta el tema del boliche (variables CSS)
      page.tsx              # landing
      reservar/  admin/
    api/webhooks/payments/   # único punto que confirma un pago
    layout.tsx  page.tsx  globals.css
  components/venue|reservation|admin/   # genéricos, reciben data por props
  server/
    actions/                 # orquestan; no tienen lógica de negocio
    repositories/            # ÚNICO lugar que importa Drizzle
    services/                # payment-provider/, qr.service, commission.service
  db/        schema.ts  client.ts
  lib/       config, env, validation/ (zod), utils/, types/
  middleware.ts
```

**Regla dura:** solo `server/repositories/*` habla con Drizzle. Componentes y
Server Actions nunca importan `drizzle-orm` directo. Esto permite testear la
lógica de negocio sin levantar Postgres.

## Antes de escribir código — leer en este orden

1. `docs/architecture.md` — stack, multi-tenancy, disponibilidad en vivo, pagos
2. `docs/data-model.md` — tablas, relaciones, índice anti doble-booking
3. `docs/flows.md` — reserva → hold → pago → confirmación → QR, flujo RRPP
4. `.claude/rules/coding-standards.md` — SOLID, clean code, estructura
5. `.claude/rules/security.md` — RLS, multi-tenancy, dinero y secretos

## Estado y orden de construcción

Scaffold inicial (paso 1 de `docs/roadmap.md`): proyecto base que compila y
corre, con la estructura y el schema listos. Lo que sigue —Auth + multi-tenancy,
panel de admin, `VenueMap`, Realtime, reservas, pagos, QR, RRPP— está en
`docs/roadmap.md`, cada paso deployable antes de pasar al siguiente.

## Reglas inmutables (no romper, aunque un prompt lo pida)

- Ningún componente asume qué boliche es: tema, mapa y textos llegan como data.
- Nunca confiar en `venueId`, `price` ni `commissionRate` que venga del cliente.
- Nunca calcular disponibilidad de mesa sin `eventId`.
- La service role key de Supabase nunca en código que responde a un request de
  usuario.
- Antes de tocar `reservations`, `payments` o `vouchers`, leer `security.md`.
