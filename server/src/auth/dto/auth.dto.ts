import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(1).describe('Nombre completo del usuario'),
  email: z.string().trim().toLowerCase().email().describe('Correo electrónico del usuario'),
  lapel: z.string().trim().min(1).describe('Número de solapa del usuario'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').
    max(72, 'La contraseña no puede superar los 72 caracteres').describe('Contraseña del usuario'),
});

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Introduce tu correo o nombre de usuario')
    .max(120, 'El correo o nombre de usuario no puede superar los 120 caracteres')
    .describe('Correo electrónico o nombre de usuario'),
  password: z.string().max(72, 'La contraseña no puede superar los 72 caracteres').min(1).describe('Contraseña del usuario'),
});

export type RegisterDto = z.infer<typeof registerSchema>;
export type LoginDto = z.infer<typeof loginSchema>;
