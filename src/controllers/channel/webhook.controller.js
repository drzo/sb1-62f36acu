export class ChannelWebhookController {
  listWebhooks(req, res, next) {
    try {
      const { channel_id, status } = req.query;
      res.json([{
        id: "sample-webhook-id",
        channel_id: channel_id || "sample-channel-id",
        event_type: "order.created",
        url: "https://example.com/webhook",
        headers: {
          "X-Custom-Header": "value"
        },
        secret: "webhook_secret",
        status: status || "active",
        created_at: new Date().toISOString()
      }]);
    } catch (error) {
      next(error);
    }
  }

  createWebhook(req, res, next) {
    try {
      const webhook = req.body;
      res.status(201).json({
        id: "new-webhook-id",
        ...webhook,
        created_at: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }
}