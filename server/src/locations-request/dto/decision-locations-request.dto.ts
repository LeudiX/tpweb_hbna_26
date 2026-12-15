import { z } from 'zod';

export const approveLocationsRequestSchema = z.object({
  official: z.boolean().optional().default(false).describe('Whether the new location is official'),
  response: z.string().trim().optional().describe('Response visible to the applicant'),
});

export type ApproveLocationsRequestDto = z.infer<
  typeof approveLocationsRequestSchema
>;

export const rejectLocationsRequestSchema = z.object({
  reason: z.string().trim().min(1).describe('Reason visible to the applicant'),
});

export type RejectLocationsRequestDto = z.infer<
  typeof rejectLocationsRequestSchema
>;
