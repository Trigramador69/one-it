'use client';

import { createBrowserClient } from '@supabase/ssr';

// Cliente de Supabase para el navegador. Solo lo usa el canal de Realtime
// (lectura de disponibilidad) y el estado de sesión en la UI. Todo lo que
// escribe pasa por un Server Action, nunca por este cliente (architecture.md).
export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
