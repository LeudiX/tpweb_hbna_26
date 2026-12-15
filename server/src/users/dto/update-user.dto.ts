import { z } from 'zod';
import { Role } from '../../generated/prisma/enums.js';
import { createUserSchema } from './create-user.dto.js';

// No heredar los valores por defecto del alta: un PATCH parcial no debe
// sobrescribir rol o estado con los valores iniciales.
export const updateUserSchema = createUserSchema.partial().extend({
  role: z.enum(Role).optional(),
  is_resident: z.boolean().optional(),
  suspended: z.boolean().optional(),
  reason_suspension: z.string().nullable().optional(),
});

export type UpdateUserDto = z.infer<typeof updateUserSchema>;
