export class ChannelProductController {
  listProducts(req, res, next) {
    try {
      const { channel_id, status } = req.query;
      res.json([{
        id: "sample-product-id",
        channel_id,
        source_product_id: "source-123",
        status: status || "pending",
        external_id: "ext-123",
        sync_data: {}
      }]);
    } catch (error) {
      next(error);
    }
  }

  getProduct(req, res, next) {
    try {
      const { id } = req.params;
      res.json({
        id,
        channel_id: "sample-channel-id",
        source_product_id: "source-123",
        status: "pending",
        external_id: "ext-123",
        sync_data: {}
      });
    } catch (error) {
      next(error);
    }
  }

  createProduct(req, res, next) {
    try {
      const product = req.body;
      res.status(201).json({
        id: "new-product-id",
        ...product,
        created_at: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }

  updateProduct(req, res, next) {
    try {
      const { id } = req.params;
      const product = req.body;
      res.json({
        id,
        ...product,
        updated_at: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }
}