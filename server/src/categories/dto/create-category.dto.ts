import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().trim().min(1).describe('The name of the category'),
  description: z.string().trim().min(1).describe('Category description'),
  icon: z.string().trim().min(1).optional().describe('Icon name used by the frontend'),
  color: z.string().trim().min(1).optional().describe('Hex color used by the frontend'),
});

export type CreateCategoryDto = z.infer<typeof createCategorySchema>;
