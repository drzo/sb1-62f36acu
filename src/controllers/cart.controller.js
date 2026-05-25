export class CartController {
  getCurrentCart(req, res, next) {
    try {
      res.json({
        id: "sample-cart-id",
        items: [],
        total: 0
      });
    } catch (error) {
      next(error);
    }
  }

  createCart(req, res, next) {
    try {
      res.status(201).json({
        id: "new-cart-id",
        items: [],
        total: 0
      });
    } catch (error) {
      next(error);
    }
  }

  addCartItem(req, res, next) {
    try {
      const { product_id, quantity } = req.body;
      res.json({
        id: "cart-id",
        items: [{
          product_id,
          quantity,
          price: 0
        }],
        total: 0
      });
    } catch (error) {
      next(error);
    }
  }
}