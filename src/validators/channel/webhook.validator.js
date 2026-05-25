import { z } from 'zod';
import { ChannelWebhookSchema } from '../../schemas/channel/webhook.schema.js';

export function validateChannelWebhook(req, res, next) {
  try {
    ChannelWebhookSchema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: error.errors });
  }
}