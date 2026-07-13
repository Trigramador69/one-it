import { db } from '@/db/client';
import { profiles } from '@/db/schema';

// Repository de profiles. profiles.id == auth.users.id (Supabase Auth).
export const profilesRepository = {
  /** Crea o actualiza el perfil del usuario. Idempotente por id. */
  async upsert(input: { id: string; fullName: string; email: string }) {
    await db
      .insert(profiles)
      .values(input)
      .onConflictDoUpdate({
        target: profiles.id,
        set: { fullName: input.fullName, email: input.email },
      });
  },
};
