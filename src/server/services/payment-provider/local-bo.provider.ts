import type {
  PaymentProvider,
  CreateCheckoutInput,
  CheckoutSession,
  PaymentEvent,
} from './index';

// Proveedor local boliviano (tarjeta + QR/billetera móvil, regulado por ASFI).
// Implementación pendiente — paso 7 del roadmap. El scaffold define la clase
// para fijar el contrato; los métodos se completan al integrar la pasarela.

export class LocalBoPaymentProvider implements PaymentProvider {
  createCheckout(_input: CreateCheckoutInput): Promise<CheckoutSession> {
    throw new Error('LocalBoPaymentProvider.createCheckout: no implementado');
  }

  verifyWebhook(_payload: unknown, _signature: string): PaymentEvent {
    throw new Error('LocalBoPaymentProvider.verifyWebhook: no implementado');
  }
}
