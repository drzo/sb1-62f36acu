export class ChannelUserController {
  listUsers(req, res, next) {
    try {
      const { channel_id, role } = req.query;
      res.json([{
        id: "sample-channel-user-id",
        channel_id: channel_id || "sample-channel-id",
        user_id: "sample-user-id",
        role: role || "admin",
        permissions: ["manage_products", "manage_orders"],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }]);
    } catch (error) {
      next(error);
    }
  }

  createUser(req, res, next) {
    try {
      const user = req.body;
      res.status(201).json({
        id: "new-channel-user-id",
        ...user,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }
}