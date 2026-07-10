# Flujos

## Reserva → hold → pago → confirmación

```mermaid
sequenceDiagram
    actor U as Cliente
    participant FE as Next.js (cliente)
    participant SA as Server action
    participant DB as Postgres (Drizzle)
    participant PAY as Pasarela de pagos
    participant CRON as pg_cron

    U->>FE: Selecciona mesa en el mapa
    FE->>SA: createReservation(tableId, eventId)
    SA->>DB: INSERT reservation (status=pending, hold_expires_at=+N min)
    DB-->>SA: creada, o error si ya está tomada (constraint)
    SA-->>FE: redirige a checkout
    U->>FE: Completa el pago
    FE->>SA: confirmPayment(reservationId)
    SA->>PAY: procesa el pago
    PAY-->>SA: webhook: pago exitoso
    SA->>DB: UPDATE status=confirmed, snapshot de comisión, INSERT voucher
    DB-->>FE: Realtime notifica "mesa confirmada" a todos los conectados
    SA-->>U: envía entrada/QR por correo

    Note over CRON,DB: si el pago nunca llega
    CRON->>DB: cada minuto, expira los pending vencidos
    DB-->>FE: Realtime notifica "mesa liberada"
```

Puntos a respetar al implementar:

- `createReservation` valida `eventId` + `tableId` contra el índice único
  parcial (ver `docs/data-model.md`) — no reimplementar ese chequeo en
  JavaScript, dejar que Postgres lo rechace y capturar el error.
- El precio se lee de `tables.base_price` en el servidor. Nunca se acepta un
  `price` que venga del cliente.
- `confirmPayment` solo debe correr desde el webhook verificado de la
  pasarela, no desde un botón "ya pagué" del cliente sin verificación server
  a server.

## RRPP

```mermaid
sequenceDiagram
    actor R as RRPP
    actor C as Cliente
    participant FE as Plataforma ONE
    participant DB as Postgres

    alt RRPP reserva por el cliente
        R->>FE: Inicia sesión como RRPP
        R->>FE: Selecciona mesa + datos del cliente final
        FE->>DB: INSERT reservation (rrpp_id = el suyo)
    else Cliente ingresa código de RRPP
        C->>FE: Selecciona mesa
        C->>FE: Ingresa código de RRPP en el checkout
        FE->>DB: valida código activo -> asocia rrpp_id
    end
    Note over DB: al confirmar el pago, se congela commission_rate_snapshot<br/>y se calcula commission_amount
```

Ambos caminos son válidos y no son excluyentes — algunos RRPPs prefieren no
manejar el pago del cliente, algunos clientes ya llegan con el código de
memoria.

## Validación de QR en puerta

```mermaid
sequenceDiagram
    participant DB as Postgres
    participant Mail as Servicio de email
    participant Staff as Staff de puerta
    participant App as App de validación (PWA)

    DB->>DB: reservation confirmed -> INSERT voucher (qr_token firmado)
    DB->>Mail: genera imagen QR + envía ticket
    Staff->>App: escanea el QR en la entrada
    App->>DB: valida firma + status != 'redeemed'
    DB-->>App: OK -> marca redeemed_at + redeemed_by
    App-->>Staff: check verde, o error si ya fue usado
```

El mismo flujo sirve para manillas, cortesías y fichas de consumo — solo
cambia `vouchers.type` y si `reservation_id` es null (cortesía emitida a
mano por un admin) o no (ligado a una reserva pagada).

## Expiración de holds

Job de `pg_cron`, corre cada minuto:

```sql
UPDATE reservations
SET status = 'expired'
WHERE status = 'pending'
  AND hold_expires_at < now();
```

Ese `UPDATE` es lo único que necesita el cron — el cambio de status dispara
Realtime automáticamente hacia los clientes suscritos a ese `event_id`.
