import { z } from 'zod';

// Una variable declarada pero vacía en .env (`EMAIL_FROM_ADDRESS=`) llega como
// "" y no como undefined. Para los campos opcionales tratamos "" como ausente,
// así no fallan validaciones de formato (email, url) sobre un valor vacío.
const emptyToUndefined = (v: unknown) => (v === '' ? undefined : v);

// Validación de variables de entorno en el borde del proceso. Si falta un
// secreto, la app falla al arrancar con un mensaje claro en vez de romper a
// mitad de un request. Los valores reales viven en .env.local (nunca en git);
// .env.example documenta cuáles existen.
//
// Las NEXT_PUBLIC_* son las únicas que pueden llegar al cliente. El resto solo
// existe en el servidor.

const serverSchema = z.object({
  DATABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  PAYMENT_LOCAL_BO_API_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
  PAYMENT_LOCAL_BO_WEBHOOK_SECRET: z.preprocess(emptyToUndefined, z.string().optional()),
  PAYMENT_INTL_API_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
  PAYMENT_INTL_WEBHOOK_SECRET: z.preprocess(emptyToUndefined, z.string().optional()),
  EMAIL_PROVIDER_API_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
  EMAIL_FROM_ADDRESS: z.preprocess(emptyToUndefined, z.string().email().optional()),
  QR_SIGNING_SECRET: z.string().min(1),
});

const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_APP_URL: z.string().url(),
});

// El servidor ve todo; el cliente solo las NEXT_PUBLIC_*.
const isServer = typeof window === 'undefined';

const parsed = isServer
  ? serverSchema.merge(publicSchema).safeParse(process.env)
  : publicSchema.safeParse({
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    });

if (!parsed.success) {
  throw new Error(
    `Variables de entorno inválidas o faltantes:\n${parsed.error.toString()}`,
  );
}

export const env = parsed.data as z.infer<typeof serverSchema> &
  z.infer<typeof publicSchema>;
