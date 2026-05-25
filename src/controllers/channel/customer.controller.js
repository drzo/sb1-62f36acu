export class ChannelCustomerController {
  listCustomers(req, res, next) {
    try {
      const { channel_id } = req.query;
      res.json([{
        id: "sample-customer-id",
        channel_id,
        external_id: "ext-123",
        customer_data: {},
        sync_status: "synced",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }]);
    } catch (error) {
      next(error);
    }
  }

  createCustomer(req, res, next) {
    try {
      const customer = req.body;
      res.status(201).json({
        id: "new-customer-id",
        ...customer,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }
}