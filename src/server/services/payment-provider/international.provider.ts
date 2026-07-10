import type {
  PaymentProvider,
  CreateCheckoutInput,
  CheckoutSession,
  PaymentEvent,
} from './index';

// Proveedor internacional (Stripe u otro) — opcional, solo si el negocio se
// expande fuera de Bolivia. Implementación pendiente.

export class InternationalPaymentProvider implements PaymentProvider {
  createCheckout(_input: CreateCheckoutInput): Promise<CheckoutSession> {
    throw new Error('InternationalPaymentProvider.createCheckout: no implementado');
  }

  verifyWebhook(_payload: unknown, _signature: string): PaymentEvent {
    throw new Error('InternationalPaymentProvider.verifyWebhook: no implementado');
  }
}
