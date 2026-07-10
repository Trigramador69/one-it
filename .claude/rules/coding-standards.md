# Estándares de código

Aplica a todo el código de este proyecto. Si algo en el chat contradice esto,
este archivo gana salvo que el usuario pida explícitamente lo contrario.

## Estructura de carpetas

```
src/
  app/
    [venueSlug]/
      page.tsx                    # landing del boliche
      reservar/                   # flujo de reserva del cliente
      admin/                      # panel de admin, scoped por venue_memberships
    api/
      webhooks/
        payments/route.ts         # único punto que puede confirmar un pago
  components/
    venue/                        # VenueMap, TableNode — genéricos, reciben data por props
    reservation/
    admin/
  server/
    actions/                      # Server Actions: orquestan, no contienen lógica de negocio
    repositories/                 # único lugar que importa Drizzle y arma queries
    services/
      payment-provider/
        index.ts                  # interfaz PaymentProvider
        local-bo.provider.ts
        international.provider.ts
      qr.service.ts
      commission.service.ts
  db/
    schema.ts
    client.ts
  lib/
    validation/                   # schemas de zod
    utils/
```

**Regla dura:** ningún componente de `components/` ni ninguna Server Action
importa `drizzle-orm` directo. Solo `server/repositories/*` habla con la base
de datos. Esto es lo que permite testear la lógica de negocio sin levantar
Postgres.

## SOLID aplicado a este stack (no como teoría, como regla de dónde va cada cosa)

- **SRP**: un repository = una tabla o un agregado chico (ej.
  `ReservationsRepository` no también manda emails). Un service = una
  responsabilidad (`CommissionService` solo calcula comisiones,
  `QrService` solo firma/verifica tokens).
- **OCP**: agregar un proveedor de pago nuevo significa escribir una clase
  nueva que implementa `PaymentProvider`, no tocar el switch de un service
  existente.
- **LSP**: cualquier `PaymentProvider` debe poder reemplazar a otro sin que el
  código que lo llama sepa cuál es — mismos tipos de entrada/salida, mismos
  casos de error representados igual.
- **ISP**: preferir varias interfaces chicas (`PaymentProvider`,
  `NotificationSender`) a una interfaz gigante tipo `VenueService` que hace
  reservas, pagos y emails a la vez.
- **DIP**: las Server Actions dependen de interfaces de `services/` y
  `repositories/`, nunca de un SDK externo directo ni de `fetch` a la pasarela
  directo desde la action.

## Clean code

- TypeScript estricto (`strict: true`), prohibido `any` — si algo es
  genuinamente desconocido, `unknown` + narrowing.
- Nombres: funciones `verboNombre` (`createReservation`, `expireHolds`),
  componentes `PascalCase`, variables/props `camelCase`.
- Nada de números mágicos: el tiempo de hold, los % de comisión por defecto,
  el tamaño de página de listados — todos como constantes nombradas o
  configuración, nunca literales sueltos en medio del código.
- Validación de entrada con `zod` en el borde (Server Actions y route
  handlers), nunca confiar en los tipos de TypeScript solos para lo que
  llega del cliente.
- Comentarios explican el "por qué", no el "qué" — el código ya dice qué hace.
- Manejo de errores: las Server Actions devuelven un resultado tipado
  (`{ success: true, data } | { success: false, error }`), no lanzan
  excepciones hacia el componente de cliente.
- Funciones cortas, un nivel de abstracción por función. Si una Server Action
  supera ~30 líneas, probablemente le falta delegar a un service.

## Tests mínimos esperados (no opcionales)

- Cálculo de comisión (`CommissionService`) — casos de 10%, 15%, snapshot.
- Lógica de expiración de holds.
- El índice anti doble-booking: test de integración que confirme que un
  segundo insert concurrente falla.
- Verificación de firma de QR (token válido, token alterado, token ya
  redimido).
