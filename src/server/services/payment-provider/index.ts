// Interfaz PaymentProvider — el punto de extensión para pasarelas de pago.
// Agregar un proveedor nuevo = escribir una clase que implementa esta interfaz
// (OCP), no tocar un switch existente. Cualquier implementación debe ser
// intercambiable por otra (LSP): mismos tipos de entrada/salida, mismos casos
// de error. Ver architecture.md.

export interface CreateCheckoutInput {
  reservationId: string;
  /** Monto recalculado en el servidor (base_price + extras). Nunca del cliente. */
  amount: number;
  currency: string;
  customerEmail: string;
  /** URL a la que la pasarela redirige tras el pago. */
  returnUrl: string;
}

export interface CheckoutSession {
  /** URL a la que se envía al cliente para pagar. */
  checkoutUrl: string;
  /** Referencia de la transacción en la pasarela (se guarda en payments.provider_ref). */
  providerRef: string;
}

export type PaymentEventType = 'succeeded' | 'failed' | 'refunded';

export interface PaymentEvent {
  type: PaymentEventType;
  providerRef: string;
  reservationId: string;
  amount: number;
}

export interface PaymentProvider {
  /** Crea la sesión de checkout y devuelve la URL a la que mandar al cliente. */
  createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession>;

  /**
   * Verifica la firma del webhook ANTES de procesar nada y devuelve el evento
   * normalizado. Debe lanzar si la firma es inválida. Ver security.md.
   */
  verifyWebhook(payload: unknown, signature: string): PaymentEvent;
}
