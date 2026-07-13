'use client';

import { useRouter } from 'next/navigation';
import { signOutAction } from '@/server/actions/auth.action';

export function LogoutButton() {
  const router = useRouter();

  async function onClick() {
    await signOutAction();
    router.push('/');
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded border border-neutral-300 px-3 py-2 text-sm font-medium"
    >
      Cerrar sesión
    </button>
  );
}
