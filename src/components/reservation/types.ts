import type { VenueMapTable } from '@/components/venue/VenueMap';

// Mesa enriquecida con lo que necesita el panel de detalle (sector, precio).
// VenueMap solo conoce lo genérico (VenueMapTable); esto vive en reservation/
// porque es específico del flujo de reserva del cliente.
export interface ReservableTable extends VenueMapTable {
  basePrice: string;
}
