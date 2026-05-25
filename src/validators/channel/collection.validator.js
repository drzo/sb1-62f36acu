import { z } from 'zod';
import { ChannelCollectionSchema, ChannelCollectSchema } from '../../schemas/channel/collection.schema.js';

export function validateChannelCollection(req, res, next) {
  try {
    ChannelCollectionSchema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: error.errors });
  }
}

export function validateChannelCollect(req, res, next) {
  try {
    ChannelCollectSchema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: error.errors });
  }
}