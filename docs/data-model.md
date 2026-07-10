# Modelo de datos

El schema completo y ejecutable vive en `db/schema.ts` (Drizzle ORM). Este
documento es la referencia legible de por qué está estructurado así.

## Diagrama

```mermaid
erDiagram
    VENUES ||--o{ VENUE_MEMBERSHIPS : has
    VENUES ||--o{ SECTORS : has
    VENUES ||--o{ TABLES : has
    VENUES ||--o{ EVENTS : has
    VENUES ||--o{ TEAMS : has
    VENUES ||--o{ EXTRA_PRODUCTS : has
    VENUES ||--o{ VOUCHERS : has

    PROFILES ||--o{ VENUE_MEMBERSHIPS : has
    PROFILES ||--o{ RESERVATIONS : makes
    PROFILES ||--o| RRPPS : "is (opcional)"

    TEAMS ||--o{ RRPPS : has
    RRPPS ||--o{ RESERVATIONS : refers

    SECTORS ||--o{ TABLES : has
    TABLES ||--o{ RESERVATIONS : "booked in"

    EVENTS ||--o{ RESERVATIONS : has

    RESERVATIONS ||--o{ PAYMENTS : has
    RESERVATIONS ||--o{ RESERVATION_EXTRAS : has
    RESERVATIONS ||--o{ VOUCHERS : generates

    EXTRA_PRODUCTS ||--o{ RESERVATION_EXTRAS : "ordered as"

    VENUES {
        uuid id PK
        varchar slug
        text name
        jsonb theme
        boolean is_active
    }
    PROFILES {
        uuid id PK
        text full_name
        text email
    }
    VENUE_MEMBERSHIPS {
        uuid id PK
        uuid venue_id FK
        uuid user_id FK
        enum role
    }
    TEAMS {
        uuid id PK
        uuid venue_id FK "null = team ONE"
        text name
    }
    RRPPS {
        uuid id PK
        uuid user_id FK
        uuid team_id FK
        varchar code
    }
    SECTORS {
        uuid id PK
        uuid venue_id FK
        text name
        numeric commission_rate
    }
    TABLES {
        uuid id PK
        uuid venue_id FK
        uuid sector_id FK
        varchar label
        numeric pos_x
        numeric pos_y
    }
    EVENTS {
        uuid id PK
        uuid venue_id FK
        text name
        timestamp event_date
    }
    RESERVATIONS {
        uuid id PK
        uuid event_id FK
        uuid table_id FK
        uuid user_id FK
        uuid rrpp_id FK
        enum status
        timestamp hold_expires_at
        numeric price
        numeric commission_amount
    }
    PAYMENTS {
        uuid id PK
        uuid reservation_id FK
        enum provider
        enum status
        numeric amount
    }
    EXTRA_PRODUCTS {
        uuid id PK
        uuid venue_id FK
        text name
        numeric price
    }
    RESERVATION_EXTRAS {
        uuid id PK
        uuid reservation_id FK
        uuid product_id FK
        integer quantity
    }
    VOUCHERS {
        uuid id PK
        uuid venue_id FK
        uuid reservation_id FK
        enum type
        text qr_token
        enum status
    }
```

## Decisiones que no son obvias leyendo el schema

**`events` existe porque la disponibilidad es por noche, no por mesa.** La
mesa 42 puede estar libre el jueves y confirmada el viernes. Toda query de
disponibilidad filtra por `event_id` + `table_id`, nunca solo por `table_id`.

**El índice único parcial en `reservations` es la defensa real contra el
doble-booking:**

```ts
oneActiveReservationPerTable: uniqueIndex('one_active_reservation_per_table')
  .on(table.eventId, table.tableId)
  .where(sql`${table.status} IN ('pending', 'confirmed')`)
```

Esto vive en Postgres, no en el código de la Server Action. Si dos usuarios
disparan la reserva al mismo tiempo, el segundo `insert` falla en la base de
datos — no hay condición de carrera que dependa de que el servidor de Next.js
llegue "a tiempo".

**`commission_rate` vive en `sectors`, pero se congela en `reservations` al
confirmar** (`commission_rate_snapshot`, `commission_amount`). Si mañana
cambia el % del sector, los reportes históricos de comisión de un RRPP no
deben moverse retroactivamente.

**`venue_memberships` es la tabla que resuelve "algunos socios tienen 1
boliche, otros 2 o 3".** Es una relación N:N simple entre `profiles` y
`venues` con un `role`. El panel de admin no se divide por boliche a nivel de
código — se filtra por esta tabla (reforzado con RLS).

**`vouchers` es una sola tabla para entrada, manilla, cortesía y ficha de
consumo**, diferenciados por `type`. `reservation_id` es nullable porque una
cortesía puede emitirse sin que exista una reserva pagada detrás.

**`teams.venue_id` es nullable** — `null` representa el "team ONE", el equipo
transversal que no pertenece a un solo boliche.

## Convenciones

- Todas las tablas usan `uuid` como PK (`defaultRandom()`), nunca IDs
  secuenciales expuestos al cliente.
- Montos de dinero: `numeric(10,2)`, nunca `float`/`real`.
- Timestamps siempre `withTimezone: true`.
- Toda FK hacia una entidad "de negocio" (no de catálogo) usa `onDelete`
  explícito y pensado (`cascade` para datos que no tienen sentido huérfanos,
  `restrict` para lo que no debería poder borrarse mientras haya referencias,
  `set null` para lo opcional como `rrpp_id` en `reservations`).
