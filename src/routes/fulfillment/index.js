import { Router } from 'express';

const router = Router();

router.get('/', (req, res) => {
  res.json([{
    id: "sample-fulfillment-id",
    order_id: "order-123",
    status: "processing",
    tracking_number: "TRACK123456",
    carrier: "FedEx",
    items: [{
      product_id: "prod-123",
      quantity: 2
    }],
    created_at: new Date().toISOString()
  }]);
});

router.post('/', (req, res) => {
  res.status(201).json({
    id: "new-fulfillment-id",
    ...req.body,
    status: "pending",
    created_at: new Date().toISOString()
  });
});

export { router };