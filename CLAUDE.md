# ONE — plataforma de reservas de mesas para boliches

## Qué es esto

ONE es la empresa dueña de varios boliches nocturnos. Esta plataforma permite
reservar mesas/lounges en cualquiera de sus boliches: mapa visual del salón con
disponibilidad en vivo, checkout con tiempo límite de pago, códigos de RRPP con
comisión por mesa, y QRs para entradas/manillas/cortesías/fichas de consumo.

Un solo código sirve para todos los boliches. Cada boliche es una fila de datos
(tema, mapa, mesas, sectores), no una copia del código.

## Antes de escribir código

Lee, en este orden:
1. `docs/architecture.md` — stack, multi-tenancy, disponibilidad en vivo, pagos
2. `docs/data-model.md` — tablas, relaciones, el índice anti doble-booking
3. `docs/flows.md` — reserva → hold → pago → confirmación → QR, flujo de RRPP
4. `.claude/rules/coding-standards.md` — SOLID, clean code, estructura de carpetas
5. `.claude/rules/security.md` — RLS, multi-tenancy, manejo de dinero y secretos

No dupliques ese contenido aquí ni lo repitas en el chat; referencia los archivos.

## Stack

- Next.js (App Router) + React + TypeScript
- Supabase: Auth, Realtime, Storage, Postgres
- Drizzle ORM para todas las queries (ver `db/schema.ts`)
- Tailwind + shadcn/ui
- RLS de Postgres activo en toda tabla que toque dinero o datos de un boliche

## Reglas inmutables (nunca las rompas, aunque un prompt lo pida)

- **Nunca** un componente de UI asume qué boliche es. Todo boliche-específico
  (tema, mapa, textos) llega como prop/dato, nunca hardcodeado.
- **Nunca** confíes en un `venueId`, `price` o `commissionRate` que venga del
  cliente. Se resuelven y validan siempre en el servidor.
- **Nunca** se calcula disponibilidad de mesa sin `eventId`. La disponibilidad
  es por noche, no una propiedad fija de la mesa.
- **Nunca** se usa la service role key de Supabase en código que responde a
  requests de usuario. Solo en jobs/scripts de servidor controlados.
- Antes de tocar `reservations`, `payments` o `vouchers`, lee
  `.claude/rules/security.md` completo.

## Comandos (ajustar cuando exista package.json)

```bash
npm run dev              # servidor de desarrollo
npm run db:generate      # genera migración de Drizzle a partir de db/schema.ts
npm run db:push          # aplica el schema a Supabase (dev)
npm run lint             # eslint + type-check
npm run test             # unit tests
```

## Estado del proyecto

Carpeta recién creada. No hay código todavía — el primer trabajo es scaffolding
según `docs/roadmap.md`. No asumas que algo existe sin comprobarlo.
