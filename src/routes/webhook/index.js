import { Router } from 'express';

const router = Router();

router.get('/', (req, res) => {
  res.json([{
    id: "sample-webhook-id",
    url: "https://example.com/webhook",
    events: ["product.created", "order.updated"],
    status: "active",
    secret: "webhook_secret_123",
    created_at: new Date().toISOString()
  }]);
});

router.post('/', (req, res) => {
  res.status(201).json({
    id: "new-webhook-id",
    ...req.body,
    status: "active",
    created_at: new Date().toISOString()
  });
});

export { router };