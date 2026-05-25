import { Router } from 'express';

const router = Router();

router.get('/', (req, res) => {
  res.json([{
    id: "sample-import-id",
    type: "products",
    source: "https://example.com/data.csv",
    status: "completed",
    results: {
      total: 100,
      success: 95,
      errors: ["Invalid SKU for row 5"]
    },
    created_at: new Date().toISOString()
  }]);
});

router.post('/', (req, res) => {
  res.status(202).json({
    id: "new-import-id",
    type: req.body.type || "products",
    source: req.body.source,
    status: "pending",
    created_at: new Date().toISOString()
  });
});

export { router };