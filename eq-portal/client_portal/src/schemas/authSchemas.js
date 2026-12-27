import { z } from "zod";

// Esquema para el Login 
export const schemaLogin = z.object({
  username: z.string().min(1, "El usuario es obligatorio"),
  password: z.string().min(1, "La contraseña es obligatoria"),
});

// Esquema para el Registro y sus validaciones
export const schemaRegistro = z.object({
  username: z.string().min(4, "El usuario debe tener al menos 4 caracteres"),
  email: z.string().email("Ingresa un correo electrónico válido"),
  ci: z.string().regex(/^\d{11}$/, "El CI debe tener exactamente 11 dígitos numéricos"),
  rol: z.enum(["admin", "editor"]),
  password: z.string()
    .min(8, "La contraseña debe tener al menos 8 caracteres")
    .regex(/[A-Z]/, "Debe contener al menos una letra mayúscula")
    .regex(/[0-9]/, "Debe contener al menos un número")
    .regex(/[^A-Za-z0-9]/, "Debe contener al menos un carácter especial (ej. @, #, $, etc.)"),
  confirmPassword: z.string().min(1, "Debes confirmar la contraseña"),
})
// Para combrobar que las dos contraseñas son iguales
.refine((data) => data.password === data.confirmPassword, {
  message: "Las contraseñas no coinciden",
  path: ["confirmPassword"], // Esto hace que el error aparezca en el input de confirmación
});

export const schemaEditarUsuario = z.object({
  username: z.string().min(4).max(150),
  email: z.string().email(),
  ci: z.string().regex(/^\d{11}$/, "El CI debe tener 11 dígitos"),
  password: z.string().optional().or(z.literal("")),
  confirmPassword: z.string().optional().or(z.literal("")),
}).refine((data) => {
  // Si no se escribe contraseña, no validar reglas
  if (!data.password) return true;
  return true; // aquí podrías validar mayúscula, número, especial, etc.
}, { path: ["password"], message: "Contraseña inválida" })
.refine((data) => {
  if (!data.password && !data.confirmPassword) return true;
  return data.password === data.confirmPassword;
}, { path: ["confirmPassword"], message: "Las contraseñas no coinciden" });
