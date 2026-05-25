export class ChannelSourceController {
  listSources(req, res, next) {
    try {
      const { channel_id, source_id, status } = req.query;
      res.json([{
        id: "sample-channel-source-id",
        channel_id: channel_id || "sample-channel-id",
        source_id: source_id || "sample-source-id",
        mapping_rules: [{
          field: "title",
          transform: "uppercase",
          target_field: "name"
        }],
        sync_schedule: {
          frequency: "daily",
          time: "00:00",
          day: 1
        },
        status: status || "active",
        created_at: new Date().toISOString()
      }]);
    } catch (error) {
      next(error);
    }
  }

  createSource(req, res, next) {
    try {
      const source = req.body;
      res.status(201).json({
        id: "new-channel-source-id",
        ...source,
        created_at: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }
}