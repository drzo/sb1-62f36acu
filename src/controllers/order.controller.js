export class OrderController {
  list(req, res, next) {
    try {
      res.json({ message: 'List orders' });
    } catch (error) {
      next(error);
    }
  }

  get(req, res, next) {
    try {
      res.json({ message: 'Get order' });
    } catch (error) {
      next(error);
    }
  }

  create(req, res, next) {
    try {
      res.status(201).json({ message: 'Create order' });
    } catch (error) {
      next(error);
    }
  }

  update(req, res, next) {
    try {
      res.json({ message: 'Update order' });
    } catch (error) {
      next(error);
    }
  }

  delete(req, res, next) {
    try {
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
}