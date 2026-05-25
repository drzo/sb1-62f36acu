export class SourceOrderController {
  listOrders(req, res, next) {
    try {
      const { source_id, sync_status } = req.query;
      res.json([{
        id: "sample-source-order-id",
        source_id: source_id || "sample-source-id",
        external_id: "ext-123",
        order_data: {},
        sync_status: sync_status || "synced",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }]);
    } catch (error) {
      next(error);
    }
  }

  getOrder(req, res, next) {
    try {
      const { id } = req.params;
      res.json({
        id,
        source_id: "sample-source-id",
        external_id: "ext-123",
        order_data: {},
        sync_status: "synced",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }

  createOrder(req, res, next) {
    try {
      const order = req.body;
      res.status(201).json({
        id: "new-source-order-id",
        ...order,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }

  updateOrder(req, res, next) {
    try {
      const { id } = req.params;
      const order = req.body;
      res.json({
        id,
        ...order,
        updated_at: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }
}