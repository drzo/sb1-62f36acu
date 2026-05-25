import { Router } from 'express';

const router = Router();

router.get('/', (req, res) => {
  res.json([{
    id: "sample-export-id",
    type: "products",
    format: "csv",
    status: "completed",
    url: "https://example.com/exports/sample.csv",
    created_at: new Date().toISOString()
  }]);
});

router.post('/', (req, res) => {
  res.status(202).json({
    id: "new-export-id",
    type: req.body.type || "products",
    format: req.body.format || "csv", 
    status: "pending",
    created_at: new Date().toISOString()
  });
});

export { router };