import { z } from 'zod';
import { LocationRequestStatus } from '../../generated/prisma/enums.js';
import { createLocationsRequestSchema } from './create-locations-request.dto.js';

// Evita que el valor por defecto de `status` del alta se aplique en un PATCH.
export const updateLocationsRequestSchema = createLocationsRequestSchema
  .partial()
  .extend({
    status: z.enum(LocationRequestStatus).optional(),
    done_at: z.coerce.date().optional(),
  });

export type UpdateLocationsRequestDto = z.infer<
  typeof updateLocationsRequestSchema
>;
