import { z } from 'zod';

export const createComplaintSchema = z.object({
  eventId: z.string().trim().min(1).describe('The id of the event the complaint belongs to'),
  reason: z.string().trim().min(1).describe('The reason of the complaint'),
  ignored: z.boolean().optional().describe('Whether a manager dismissed the complaint'),
});

export type CreateComplaintDto = z.infer<typeof createComplaintSchema>;
