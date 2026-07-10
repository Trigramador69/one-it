# Seguridad y multi-tenancy

Estas reglas aplican con más peso que la conveniencia de "hacerlo andar
rápido". Si seguirlas al pie de la letra hace algo más lento de construir,
igual se siguen.

## RLS es la defensa real, no una formalidad

- Toda tabla que contenga datos de un boliche específico o dinero
  (`reservations`, `payments`, `vouchers`, `venue_memberships`, `sectors`,
  `tables`, `events`, `extra_products`) tiene RLS activo en Postgres.
- Las políticas se basan en `venue_memberships`: un `venue_admin` solo puede
  leer/escribir filas de los boliches donde tiene membership. Un
  `super_admin` (team ONE) no tiene esa restricción.
- El código de aplicación (Server Actions) también valida esto — RLS es la
  segunda capa, no la única, pero tampoco se desactiva "para simplificar".

## Nunca confiar en el cliente para

- `venueId`, `tableId`, `eventId` sueltos sin revalidar que pertenecen entre sí
  (una mesa de otro boliche no debería poder reservarse en un evento que no es
  el suyo).
- `price` o `commissionRate` — siempre se leen del servidor
  (`tables.base_price`, `sectors.commission_rate`), nunca del payload que
  manda el formulario.
- El estado "ya pagué" — solo un webhook verificado de la pasarela puede
  mover una reserva a `confirmed`.

## Service role key de Supabase

- Solo se usa en: el job de `pg_cron`/función programada que expira holds, y
  scripts de administración corridos manualmente por el equipo.
- Nunca en una Server Action que responde a un request de usuario. Ahí se usa
  el cliente con el JWT del usuario, para que RLS aplique de verdad.

## Pagos

- Todo webhook de la pasarela se verifica por firma antes de procesar
  cualquier cosa (`PaymentProvider.verifyWebhook`).
- Los webhooks deben ser idempotentes: si la pasarela reintenta la misma
  notificación, no se debe duplicar el voucher ni la confirmación.
- Los montos que se le mandan a la pasarela en el checkout se recalculan en el
  servidor a partir de `tables.base_price` + extras, nunca se reenvía un total
  que mandó el cliente.

## QR / vouchers

- El token del QR se firma con un secreto que solo vive en el servidor
  (`QR_SIGNING_SECRET`). La validación en la puerta llama a un endpoint del
  servidor, nunca verifica la firma en el cliente.
- Un voucher redimido (`status = 'redeemed'`) no puede volver a marcarse
  como válido desde el endpoint de escaneo — solo un admin puede revertirlo
  manualmente, y esa acción debe quedar registrada (quién, cuándo).

## Secretos

- Nada de claves en el código. Todo vía variables de entorno (`.env.example`
  documenta cuáles existen, nunca con valores reales).
- `.env` y `.env.local` van en `.gitignore` desde el primer commit.
