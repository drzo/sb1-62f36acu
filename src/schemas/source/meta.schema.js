import { z } from 'zod';

export const SourceMetaSchema = z.object({
  id: z.string().uuid().optional(),
  source_id: z.string().uuid(),
  key: z.string().min(1),
  value: z.record(z.any()),
  created_at: z.string().datetime().optional(),
  updated_at: z.string().datetime().optional()
});