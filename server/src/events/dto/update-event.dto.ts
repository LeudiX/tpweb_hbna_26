import { z } from 'zod';
import { createEventSchema } from './create-event.dto.js';

export const updateEventSchema = createEventSchema.partial().extend({
  // Solo un administrador puede reasignar el organizador.
  organizerId: z.string().trim().min(1).optional(),
});

export type UpdateEventDto = z.infer<typeof updateEventSchema>;
