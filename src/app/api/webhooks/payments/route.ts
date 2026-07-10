import { NextResponse, type NextRequest } from 'next/server';

// ÚNICO punto que puede confirmar un pago (coding-standards.md). Todo webhook
// se verifica por firma con PaymentProvider.verifyWebhook ANTES de procesar, y
// debe ser idempotente: si la pasarela reintenta, no se duplica el voucher ni
// la confirmación (security.md). Implementación pendiente — paso 7 del roadmap.

export async function POST(_request: NextRequest) {
  return NextResponse.json({ error: 'no implementado' }, { status: 501 });
}
