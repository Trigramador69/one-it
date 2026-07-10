# Orden sugerido de construcción

No es un checklist para mantener actualizado — es la secuencia lógica de
dependencias. Bórralo o resúmelo una vez que el proyecto tenga su propio
tracker de tareas.

1. **Proyecto base**: Next.js + TS + Tailwind + shadcn, conexión a Supabase,
   `db/schema.ts` aplicado con `drizzle-kit push`.
2. **Auth + multi-tenancy**: login/signup con Supabase Auth, middleware que
   resuelve `[venueSlug]`, layout que inyecta el tema del boliche.
3. **Panel de admin mínimo**: CRUD de `sectors` y `tables` (posición del
   hotspot incluida) para poder cargar un boliche de prueba con sus ~90 mesas.
4. **`VenueMap`**: componente único que pinta el croquis + hotspots desde
   `tables.pos_x/pos_y`, coloreado por status. Sin Realtime todavía — solo
   lectura estática de un `event_id` de prueba.
5. **Realtime**: suscripción al canal del evento, disponibilidad en vivo real.
6. **Flujo de reserva + hold**: `createReservation`, índice anti doble-booking,
   job de `pg_cron` para expiración.
7. **Pagos**: adaptador `PaymentProvider`, primero la implementación local
   boliviana, webhook verificado, `confirmPayment`.
8. **QR**: generación de voucher al confirmar, envío de email, PWA de
   validación para el staff de puerta.
9. **RRPP y comisiones**: `teams`, `rrpps`, código en checkout, login de RRPP,
   snapshot de comisión, reporte básico por RRPP/team.
10. **Extras**: manillas adicionales (`extra_products`), RLS afinado para
    `venue_admin` multi-boliche, pulido de theming por boliche.

Cada paso debería ser deployable y demostrable antes de pasar al siguiente —
evitar construir varias piezas en paralelo sin poder probarlas de punta a
punta.
