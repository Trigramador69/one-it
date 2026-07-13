'use server';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import { profilesRepository } from '@/server/repositories/profiles.repository';
import { signInSchema, signUpSchema } from '@/lib/validation/auth';
import { ok, fail, type ActionResult } from '@/lib/types/action-result';

// Server Actions de auth. Orquestan (validan con zod, delegan a Supabase Auth y
// al repository) y devuelven un ActionResult tipado — no lanzan hacia el
// cliente. La navegación tras el éxito la hace el componente cliente.

export async function signUpAction(
  input: unknown,
): Promise<ActionResult<{ userId: string }>> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Datos inválidos');
  }

  const { fullName, email, password } = parsed.data;
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });
  if (error) return fail(error.message);
  if (!data.user) return fail('No se pudo crear el usuario');

  // El perfil vive en nuestra tabla (extiende auth.users con datos propios).
  await profilesRepository.upsert({ id: data.user.id, fullName, email });

  return ok({ userId: data.user.id });
}

export async function signInAction(input: unknown): Promise<ActionResult<null>> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Datos inválidos');
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  // No se filtra si el email existe o no: mismo mensaje para ambos casos.
  if (error) return fail('Email o contraseña incorrectos');

  return ok(null);
}

export async function signOutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
}
