import { z } from "zod";

// Esquema para el Login 
export const schemaLogin = z.object({
  username: z.string().min(1, "El usuario es obligatorio"),
  password: z.string().min(1, "La contraseña es obligatoria"),
});

// Mensaje de error para la contraseña (solo el primer problema encontrado)
const obtenerErrorPassword = (value) => {
  if (!value) return "La contraseña es obligatoria";
  if (value.length < 8) return "La contraseña debe tener al menos 8 caracteres";
  if (!/[A-Z]/.test(value)) return "Debe contener al menos una letra mayúscula";
  if (!/[0-9]/.test(value)) return "Debe contener al menos un número";
  if (!/[^A-Za-z0-9]/.test(value)) {
    return "Debe contener al menos un carácter especial (ej. @, #, $, etc.)";
  }
  return null;
};

const emailValido = z.string().email();

// Campos comunes para crear y editar usuarios.
// La unicidad de username, email y ci se valida en el backend entre todos los roles.
const camposUsuario = {
  username: z.string()
    .trim()
    .superRefine((value, ctx) => {
      if (!value) {
        ctx.addIssue({ code: "custom", message: "El nombre de usuario es obligatorio" });
      } else if (value.length < 4) {
        ctx.addIssue({ code: "custom", message: "El usuario debe tener al menos 4 caracteres" });
      } else if (value.length > 150) {
        ctx.addIssue({ code: "custom", message: "El usuario no puede tener más de 150 caracteres" });
      } else if (!/^[\w.@+-]+$/.test(value)) {
        ctx.addIssue({
          code: "custom",
          message: "El usuario solo puede contener letras, números y @/./+/-/_.",
        });
      }
    }),
  email: z.string()
    .trim()
    .superRefine((value, ctx) => {
      if (!value) {
        ctx.addIssue({ code: "custom", message: "El correo electrónico es obligatorio" });
      } else if (!emailValido.safeParse(value).success) {
        ctx.addIssue({ code: "custom", message: "Ingresa un correo electrónico válido" });
      }
    }),
  ci: z.string()
    .trim()
    .superRefine((value, ctx) => {
      if (!value) {
        ctx.addIssue({ code: "custom", message: "El CI es obligatorio" });
      } else if (!/^\d{11}$/.test(value)) {
        ctx.addIssue({
          code: "custom",
          message: "El CI debe tener exactamente 11 dígitos numéricos",
        });
      }
    }),
};

// Esquema para el Registro y sus validaciones
export const schemaRegistro = z.object({
  ...camposUsuario,
  rol: z.enum(["admin", "editor"]),
  password: z.string().superRefine((value, ctx) => {
    const mensaje = obtenerErrorPassword(value);
    if (mensaje) ctx.addIssue({ code: "custom", message: mensaje });
  }),
  confirmPassword: z.string().min(1, "Debes confirmar la contraseña"),
})
// Para comprobar que las dos contraseñas son iguales
.refine((data) => data.password === data.confirmPassword, {
  message: "Las contraseñas no coinciden",
  path: ["confirmPassword"], // Esto hace que el error aparezca en el input de confirmación
});

// Esquema para la edición de usuario: CI, usuario, correo y rol son obligatorios;
// la contraseña es opcional y, si se escribe, debe cumplir las reglas y coincidir.
export const schemaEditarUsuario = z.object({
  ...camposUsuario,
  rol: z.enum(["admin", "editor"], {
    message: "El rol es obligatorio",
  }),
  password: z.string().superRefine((value, ctx) => {
    if (!value) return;
    const mensaje = obtenerErrorPassword(value);
    if (mensaje) ctx.addIssue({ code: "custom", message: mensaje });
  }).optional(),
  confirmPassword: z.string().optional(),
}).refine((data) => {
  // Si no se escribe contraseña, no se exige confirmación
  if (!data.password && !data.confirmPassword) return true;
  return data.password === data.confirmPassword;
}, {
  path: ["confirmPassword"],
  message: "Las contraseñas no coinciden",
});
