export class CustomerController {
  list(req, res, next) {
    try {
      res.json({ message: 'List customers' });
    } catch (error) {
      next(error);
    }
  }

  get(req, res, next) {
    try {
      res.json({ message: 'Get customer' });
    } catch (error) {
      next(error);
    }
  }

  create(req, res, next) {
    try {
      res.status(201).json({ message: 'Create customer' });
    } catch (error) {
      next(error);
    }
  }

  update(req, res, next) {
    try {
      res.json({ message: 'Update customer' });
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