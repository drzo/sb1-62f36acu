export class SourceMetaController {
  getSourceMeta(req, res, next) {
    try {
      const { source_id } = req.query;
      
      if (!source_id) {
        return res.status(400).json({ error: 'source_id is required' });
      }

      res.json({
        id: "sample-meta-id",
        source_id,
        key: "sample_key",
        value: {
          field1: "value1",
          field2: "value2"
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }

  createSourceMeta(req, res, next) {
    try {
      const meta = req.body;
      res.status(201).json({
        id: "new-meta-id",
        ...meta,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }
}