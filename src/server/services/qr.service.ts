// QrService — única responsabilidad: firmar y verificar los tokens que van
// dentro del QR de un voucher. El secreto (QR_SIGNING_SECRET) solo vive en el
// servidor; la validación en la puerta llama a un endpoint, nunca verifica en
// el cliente. Ver security.md. Implementación pendiente — paso 8 del roadmap.

export interface QrTokenPayload {
  voucherId: string;
  venueId: string;
}

export interface QrService {
  /** Firma el payload (HMAC) y devuelve el string que se codifica en el QR. */
  sign(payload: QrTokenPayload): string;
  /** Verifica la firma y devuelve el payload, o lanza si el token es inválido. */
  verify(token: string): QrTokenPayload;
}
