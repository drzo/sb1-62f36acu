export class SourceCustomerController {
  listCustomers(req, res, next) {
    try {
      const { source_id, sync_status } = req.query;
      res.json([{
        id: "sample-source-customer-id",
        source_id: source_id || "sample-source-id",
        external_id: "ext-123",
        customer_data: {},
        sync_status: sync_status || "synced",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }]);
    } catch (error) {
      next(error);
    }
  }

  getCustomer(req, res, next) {
    try {
      const { id } = req.params;
      res.json({
        id,
        source_id: "sample-source-id",
        external_id: "ext-123",
        customer_data: {},
        sync_status: "synced",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }

  createCustomer(req, res, next) {
    try {
      const customer = req.body;
      res.status(201).json({
        id: "new-source-customer-id",
        ...customer,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }

  updateCustomer(req, res, next) {
    try {
      const { id } = req.params;
      const customer = req.body;
      res.json({
        id,
        ...customer,
        updated_at: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }
}