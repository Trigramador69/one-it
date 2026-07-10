# Arquitectura

## Diagrama

```mermaid
graph TD
    Client["Cliente<br/>Next.js / React / Tailwind"]
    MW["Middleware<br/>resuelve boliche por slug"]
    SA["Server actions<br/>Drizzle ORM"]
    Auth["Supabase Auth<br/>JWT + sesiones"]
    RT["Supabase Realtime"]
    PG["Postgres<br/>RLS + pg_cron"]
    Pay["Pasarela de pagos<br/>local BO + internacional"]
    Mail["Email + generación QR"]

    Client --> MW --> SA
    SA --> Auth
    SA --> PG
    SA --> Pay
    SA --> Mail
    PG --> RT
    RT -. "actualiza disponibilidad en vivo" .-> Client
```

El cliente nunca habla directo con Supabase salvo el canal de Realtime (solo
lectura, para pintar el mapa). Todo lo que escribe pasa por un Server Action.

## Stack y por qué

| Pieza | Elección | Por qué |
|---|---|---|
| Frontend/servidor | Next.js (App Router) + TS | Rutas dinámicas por boliche, Server Actions para no exponer una API separada |
| Auth/Realtime/Storage | Supabase | Realtime resuelve "disponibilidad en vivo" sin polling; RLS da una segunda capa de seguridad multi-tenant |
| Acceso a datos | Drizzle ORM sobre el Postgres de Supabase | Queries tipadas, migraciones controladas por el equipo, no depende del cliente auto-generado de Supabase |
| UI | Tailwind + shadcn/ui | Rápido de tematizar por boliche vía variables CSS generadas desde `venues.theme` |

**Drizzle + Supabase, cómo conviven:** Drizzle corre en Server Actions/Route
Handlers usando el connection string de Postgres de Supabase. Supabase se
encarga de Auth, Realtime y Storage. RLS queda activo igual como defensa en
profundidad — aunque el código de aplicación tenga un bug de autorización, la
base de datos no debería devolver datos de un boliche al que el usuario no
pertenece.

## Multi-tenancy: un solo código, N boliches

- Ruteo por slug: `/[boliche-slug]/...` (subdominio es una opción futura, no
  necesaria para el MVP).
- El middleware resuelve el slug → carga la fila de `venues` → inyecta tema
  (colores, logo, imágenes) como contexto/variables CSS.
- Todos los boliches usan los mismos componentes (`VenueMap`, `ReservationFlow`,
  `CheckoutModal`). Lo único que cambia entre boliches es la data que reciben
  como props. No crear un componente ni una ruta por boliche.

## Disponibilidad en vivo

1. El cliente se suscribe a un canal de Supabase Realtime filtrado por
   `event_id`.
2. Un cambio en `reservations.status` dispara el evento y Realtime lo empuja a
   todos los navegadores conectados a esa noche.
3. `VenueMap` solo necesita mapear `status → color` (libre / en proceso de pago
   / ocupada).

**Mapa data-driven, no hardcodeado:** el croquis de cada boliche es una imagen
de fondo (`venues.map_image_url`). Las mesas son hotspots posicionados por
coordenadas porcentuales (`tables.pos_x`, `tables.pos_y`) guardadas en base de
datos. Reubicar una mesa es un update, no un deploy.

**Anti doble-booking:** ver el índice único parcial en `docs/data-model.md`.
Dos clientes no pueden tomar la misma mesa aunque hagan click en el mismo
milisegundo — lo resuelve una constraint de Postgres, no el código de
aplicación.

## Reserva con tiempo límite de pago

- Al seleccionar mesa: `reservations.status = 'pending'` +
  `hold_expires_at = now() + N minutos` (configurable por boliche).
- Un job de `pg_cron` corre cada minuto y pasa a `expired` cualquier `pending`
  vencido → Realtime libera la mesa para todos automáticamente.
- La UI también valida el vencimiento al leer, para no depender únicamente del
  timing del cron.

## Pagos

**Stripe y PayPal no operan de forma nativa en Bolivia** (solo permiten pagar
hacia afuera, no cobrar acá). Por eso la pasarela va detrás de un adaptador:

```ts
interface PaymentProvider {
  createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession>;
  verifyWebhook(payload: unknown, signature: string): PaymentEvent;
}
```

Implementaciones esperadas: una para un proveedor local boliviano regulado por
ASFI (tarjeta + QR/billetera móvil) y opcionalmente una internacional si el
negocio se expande fuera de Bolivia. `payments.provider` guarda cuál se usó por
transacción.

## Roles y RLS

- `super_admin`: equipo ONE, ve todos los boliches.
- `venue_admin`: socio, acceso scoped vía `venue_memberships` (un socio puede
  estar en 1, 2 o N boliches).
- `door_staff`: solo puede validar QRs del boliche donde tiene membership.
- `rrpp`: crea reservas a nombre de su cliente con su código ya asociado.
- `customer`: cuenta estándar, ve todos los boliches, reserva en cualquiera.

RLS en Postgres usa `venue_memberships` para filtrar qué boliches puede ver
cada usuario administrativo — no se implementan paneles de admin separados por
boliche, es el mismo panel filtrado por membership.

## QR (entradas, manillas, cortesías, fichas de consumo)

- Generación: al confirmar el pago (o al emitir una cortesía manual), se crea
  un `voucher` con un token firmado (HMAC o JWT corto) y se renderiza como
  imagen QR en el ticket enviado por correo.
- Validación: una PWA simple en el teléfono del staff de puerta lee el QR,
  valida la firma y que `status != 'redeemed'`, y marca `redeemed_at` +
  `redeemed_by`.
- Todo tipo de voucher (entrada, manilla, cortesía, consumo) es la misma tabla
  con un campo `type` distinto — no crear tablas separadas por tipo.

## RRPPs y comisiones

- `teams` agrupa RRPPs por boliche, más un equipo transversal ("team ONE").
- Dos flujos soportados, no excluyentes: el RRPP se loguea y reserva a nombre
  de su cliente (su código ya asociado a su cuenta), o el cliente mismo ingresa
  el código del RRPP en el checkout.
- La comisión (`sectors.commission_rate`, 10% o 15% según sector) se copia a
  `reservations.commission_rate_snapshot` al confirmar el pago — un cambio
  futuro en el % del sector nunca debe alterar reservas ya confirmadas.
