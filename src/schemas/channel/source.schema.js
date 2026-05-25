import { z } from 'zod';

const MappingRuleSchema = z.object({
  field: z.string(),
  transform: z.string(),
  target_field: z.string()
});

const SyncScheduleSchema = z.object({
  frequency: z.enum(['hourly', 'daily', 'weekly']),
  time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
  day: z.number().int().min(1).max(7).optional()
});

export const ChannelSourceSchema = z.object({
  id: z.string().uuid().optional(),
  channel_id: z.string().uuid(),
  source_id: z.string().uuid(),
  mapping_rules: z.array(MappingRuleSchema),
  sync_schedule: SyncScheduleSchema,
  status: z.enum(['active', 'inactive']),
  created_at: z.string().datetime().optional()
});