import { z } from 'zod';

export const createEventSchema = z.object({
  name: z.string().trim().min(1).describe('The name of the event'),
  description: z.string().optional().describe('The description of the event'),
  start_date: z.coerce.date().describe('The start date of the event'),
  end_date: z.coerce.date().describe('The end date of the event'),
  its_official: z.boolean().optional().describe('Indicates if the event is official'),
  outstanding: z.boolean().optional().describe('Indicates if the event is outstanding'),
  mapId: z.string().trim().min(1).describe('The id of the map where the event takes place'),
  categoryId: z.string().trim().min(1).describe('The id of the category of the event'),
  latitude: z.number().optional().describe('The latitude of the event'),
  longitude: z.number().optional().describe('The longitude of the event'),
  organizer: z.string().trim().optional().describe('Free text organizer name'),
  place: z.string().trim().optional().describe('Place name shown in the UI'),
  faculty: z.string().trim().optional().describe('Target faculty'),
  career: z.string().trim().optional().describe('Target career'),
  art: z.string().trim().min(1).optional().describe('Illustration identifier'),
});

export type CreateEventDto = z.infer<typeof createEventSchema>;
