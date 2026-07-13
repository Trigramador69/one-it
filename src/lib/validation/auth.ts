import { z } from 'zod';

// Validación de los formularios de auth en el borde (Server Actions).

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, 'Nombre demasiado corto').max(120),
  email: z.string().email('Email inválido'),
  // Supabase limita el password a 72 bytes (bcrypt).
  password: z.string().min(8, 'Mínimo 8 caracteres').max(72),
});

export const signInSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(1, 'Ingresá tu contraseña'),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
