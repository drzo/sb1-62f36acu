import { z } from 'zod';

const AuthTokenSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1)
});

export function validateAuthToken(req, res, next) {
  try {
    AuthTokenSchema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: error.errors });
  }
}