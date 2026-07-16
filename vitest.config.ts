import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';

// Los tests de integración (reservations.repository.test.ts) necesitan
// DATABASE_URL real — a diferencia de Next.js, vitest no carga .env.local
// solo. Se hace acá, una vez, para toda la suite.
export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''));

  return {
    test: {
      environment: 'node',
      globals: true,
      include: ['src/**/*.test.ts'],
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  };
});
