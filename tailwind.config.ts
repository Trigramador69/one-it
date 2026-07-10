import type { Config } from 'tailwindcss';

// El tema de cada boliche (venues.theme) se inyecta como variables CSS en
// runtime desde el layout de [venueSlug]. Acá solo mapeamos esas variables a
// utilidades de Tailwind — ningún color de un boliche puntual vive en config.
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        venue: {
          primary: 'var(--venue-primary)',
          secondary: 'var(--venue-secondary)',
          accent: 'var(--venue-accent)',
        },
      },
    },
  },
  plugins: [],
};

export default config;
