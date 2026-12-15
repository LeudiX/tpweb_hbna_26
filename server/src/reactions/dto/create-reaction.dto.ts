import { z } from 'zod';
import { ReactionType } from '../../generated/prisma/enums.js';

export const createReactionSchema = z.object({
  eventId: z.string().min(1).describe('The id of the event the reaction belongs to'),
  type: z.enum(ReactionType).describe('Whether the reaction is positive or negative'),
});

export type CreateReactionDto = z.infer<typeof createReactionSchema>;
