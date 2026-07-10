import { fileURLToPath } from 'node:url';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // La raíz del proyecto para el tracing de archivos. Se fija explícito porque
  // hay lockfiles en directorios padre (OneDrive) que confunden la detección.
  outputFileTracingRoot: fileURLToPath(new URL('.', import.meta.url)),
  images: {
    // El croquis del boliche y logos viven en Supabase Storage.
    // Agregar aquí el host de Storage cuando exista el proyecto real.
    remotePatterns: [],
  },
};

export default nextConfig;
