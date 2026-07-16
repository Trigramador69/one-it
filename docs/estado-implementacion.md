# Estado de implementación

> Foto del proyecto al **2026-07-16**. Documento vivo: actualizar a medida que
> se cierran fases. Los detalles de arquitectura viven en `architecture.md`,
> `data-model.md` y `flows.md`; esto es solo el estado de avance y el orden de
> ataque.

## Resumen en una línea

El **scaffold está sólido**: modelo de datos completo, auth de punta a punta,
infra Supabase/Drizzle lista y todos los contratos fijados con tipos. Lo que
falta es **rellenar los stubs en orden de dependencia**, no diseñar de cero.

---

## ✅ Hecho y funcional

| Pieza | Archivo | Notas |
|---|---|---|
| Schema completo (14 tablas, 10 enums, relations) | `src/db/schema.ts` | Incluye el índice único parcial anti doble-booking. Aplicado con `db:push`. |
| Auth (signUp / signIn / signOut) | `src/server/actions/auth.action.ts` | Valida con Zod, `ActionResult` tipado, no filtra si el email existe. |
| Repo de perfiles (`upsert` idempotente) | `src/server/repositories/profiles.repository.ts` | |
| Validación de auth | `src/lib/validation/auth.ts` | Contempla el límite de 72 bytes de bcrypt. |
| Páginas login / signup + LogoutButton | `src/app/(auth)/*` | |
| Cliente Supabase server + middleware de sesión | `src/lib/supabase/*`, `src/middleware.ts` | Refresh de sesión en Edge, cookies correctas. |
| Cliente Drizzle único | `src/db/client.ts` | Conexión cacheada en dev. |
| Validación de variables de entorno | `src/lib/env.ts` | Falla al arrancar si falta un secreto; separa server vs `NEXT_PUBLIC_*`. |
| **CommissionService + tests** | `src/server/services/commission.service.ts` (+ `.test.ts`) | 5 tests pasando. |
| Seed de desarrollo | `db/seed.mjs` | Venue demo `one-club`: 3 sectores, 91 mesas, 1 evento. |
| Multi-tenancy + theming | `src/app/[venueSlug]/{layout,page,not-found}.tsx`, `get-venue.ts` | `findBySlug` cacheado por request (`react cache`); tema inyectado como CSS vars; 404 real si el slug no existe. |
| Sistema de diseño de marca | `tailwind.config.ts`, `globals.css`, `components/ui/*` | Tokens `brand-*`/`venue-*`, tipografías self-hosted, `Button`, `TicketCard`. |
| Panel admin | `src/app/[venueSlug]/admin/*`, `components/admin/*` | Autorización por `venue_memberships`; CRUD de sectores; editor visual de mesas (drag & drop sobre el croquis, o lienzo con scroll si no hay foto). |
| `VenueMap` + `/reservar` | `components/venue/VenueMap.tsx`, `app/[venueSlug]/reservar/page.tsx` | Disponibilidad real por evento; ícono lounge compartido con el admin; agrupado por sector con scroll cuando no hay croquis. |
| **Reserva + hold** | `server/actions/reservation.action.ts`, `reservations.repository.ts` | `create` deja que Postgres rechace el doble-booking (test de integración real). Precio del servidor, `hold_expires_at` con `HOLD_DURATION_MINUTES`. |

---

## 🟡 Solo contrato / stub (firma puesta, cuerpo pendiente)

| Pieza | Archivo | Qué falta |
|---|---|---|
| Confirmación de pago | `src/server/repositories/reservations.repository.ts` | `confirm` (Fase 5) |
| Providers de pago | `src/server/services/payment-provider/*` | Interfaz lista; `local-bo` e `international` lanzan "no implementado" |
| Webhook de pagos | `src/app/api/webhooks/payments/route.ts` | Devuelve 501 |
| `QrService` | `src/server/services/qr.service.ts` | HMAC sign/verify |

---

## ❌ No existe todavía

- Policies RLS finas por `venue_memberships` (la baseline mínima ya está; el afinado va en Fase 9).
- **Realtime**, generación de **QR + email**, flujo **RRPP**, **extras** en checkout.

---

## Fases (orden de ataque por dependencia)

Cada fase es deployable y demostrable antes de pasar a la siguiente.

### ✅ Fase 0 — Fundaciones **(COMPLETA)**
DoD: base viva en Supabase con un boliche de prueba y RLS activo. **Cumplido.**
- [x] `.env.local` con credenciales reales de Supabase
- [x] `npm run db:push` y verificar tablas (13 tablas + índice anti doble-booking)
- [x] **RLS** activo en las 13 tablas (`db/sql/0001_enable_rls.sql`), policies en `profiles` y `reservations` (las finas por `venue_memberships` quedan para Fase 9)
- [x] Job **`pg_cron`** de expiración de holds (`db/sql/0002_pg_cron_expire_holds.sql`)
- [x] Seed: 3 sectores + 90 mesas + 1 evento (`db/seed.mjs`)

### ✅ Fase 1 — Multi-tenancy + theming **(COMPLETA)**
DoD: `/one-club` renderiza con su tema; slug inexistente da 404. **Cumplido.**
- [x] `venues.repository.findBySlug` (vía `get-venue.ts`, cacheado por request)
- [x] Layout `[venueSlug]` inyecta `venues.theme` como variables CSS
- [x] `not-found` para venue inactivo/inexistente

### ✅ Fase 2 — Panel admin mínimo **(COMPLETA)**
DoD: un `venue_admin` crea sectores y mesas (con posición y precio) y persisten. **Cumplido.**
- [x] Guard scoped por `venue_memberships`
- [x] CRUD `sectors`
- [x] CRUD `tables` (`pos_x/pos_y`, `base_price`) — editor visual con drag & drop

### ✅ Fase 3 — VenueMap (lectura estática) **(COMPLETA)**
DoD: `/one-club/reservar` muestra las mesas posicionadas y coloreadas por status. **Cumplido.**
- [x] Render de croquis + hotspots por % (o agrupado por sector con scroll si no hay croquis)
- [x] Query de disponibilidad por `event_id` + `table_id`

### ✅ Fase 4 — Reserva + hold **(núcleo, foco de concurrencia) (COMPLETA)**
DoD: dos requests simultáneas a la misma mesa → una gana, la otra error controlado. **Cumplido, con test de integración real.**
- [x] `create` dejando que Postgres rechace el doble-booking (no chequear en JS)
- [x] Precio leído de `tables.base_price` en servidor
- [x] `hold_expires_at` + constante configurable (`HOLD_DURATION_MINUTES`, `lib/config.ts`)
- [x] `expireHolds` cableado con `pg_cron` (ya estaba, Fase 0)

### 🔴 Fase 5 — Pagos **(foco de dinero)** → MVP demostrable
DoD: pago OK confirma; reintento de webhook no duplica; "ya pagué" sin webhook no confirma.
- [ ] `LocalBoPaymentProvider` (ASFI)
- [ ] `verifyWebhook` con firma
- [ ] Webhook idempotente → `confirmPayment` (snapshot de comisión)

### 🟡 Fase 6 — Realtime (paralelizable desde F3)
DoD: reservar en un navegador repinta el mapa en otro sin refrescar.

### 🟡 Fase 7 — QR / Vouchers
DoD: confirmar envía QR por mail; escanear marca redimido; segundo escaneo falla.

### 🟡 Fase 8 — RRPP y comisiones
DoD: reserva con código de RRPP congela la comisión (el cálculo ya existe).

### 🟢 Fase 9 — Extras y pulido
`extra_products`, RLS afinado multi-boliche, theming pulido.

---

## Ruta crítica

```
F0 → F1 → F2 → F3 → F4 → F5   (= MVP vendible de punta a punta)
                    ↘ F6 en paralelo
                          F7 → F8 → F9
```

## Por dónde seguir

Fases 0-4 cerradas. **Sigue la Fase 5 — Pagos**: `LocalBoPaymentProvider`,
`verifyWebhook` con firma, y que el webhook (idempotente) dispare
`confirmPayment` con el snapshot de comisión. Es la que hace el MVP vendible
de punta a punta.
