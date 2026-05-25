export class ChannelOrderController {
  listOrders(req, res, next) {
    try {
      const { channel_id, status } = req.query;
      res.json([{
        id: "sample-order-id",
        channel_id,
        external_id: "ext-123",
        order_data: {},
        status: status || "pending",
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
        channel_id: "sample-channel-id",
        external_id: "ext-123",
        order_data: {},
        status: "pending",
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
        id: "new-order-id",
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