import { ProductService } from '../services/product.service.js';
import { logger } from '../utils/logger.js';

export class ProductController {
  constructor() {
    this.productService = new ProductService();
  }

  list(req, res, next) {
    try {
      // Extract query parameters
      const { status, sku, page, limit } = req.query;
      
      // Get products with filters
      this.productService.list({
        status, sku, page, limit
      })
        .then(products => {
          res.json(products);
        })
        .catch(error => {
          logger.error(`Error listing products: ${error.message}`, { stack: error.stack });
          next(error);
        });
    } catch (error) {
      logger.error(`Error listing products: ${error.message}`, { stack: error.stack });
      next(error);
    }
  }

  get(req, res, next) {
    try {
      const { id } = req.params;
      
      this.productService.getById(id)
        .then(product => {
          if (!product) {
            return res.status(404).json({ error: 'Product not found' });
          }
          
          res.json(product);
        })
        .catch(error => {
          logger.error(`Error getting product ${req.params.id}: ${error.message}`, { stack: error.stack });
          next(error);
        });
    } catch (error) {
      logger.error(`Error getting product ${req.params.id}: ${error.message}`, { stack: error.stack });
      next(error);
    }
  }

  create(req, res, next) {
    try {
      const productData = req.body;
      
      this.productService.create(productData)
        .then(product => {
          // Log product creation
          logger.info(`Product created: ${product.sku}`, { 
            product_id: product.id,
            user_id: req.user ? req.user.id : null
          });
          
          res.status(201).json(product);
        })
        .catch(error => {
          logger.error(`Error creating product: ${error.message}`, { stack: error.stack });
          next(error);
        });
    } catch (error) {
      logger.error(`Error creating product: ${error.message}`, { stack: error.stack });
      next(error);
    }
  }

  update(req, res, next) {
    try {
      const { id } = req.params;
      const productData = req.body;
      
      // Verify product exists
      this.productService.getById(id)
        .then(existingProduct => {
          if (!existingProduct) {
            return res.status(404).json({ error: 'Product not found' });
          }
          
          return this.productService.update(id, productData);
        })
        .then(product => {
          if (!product) return; // Already handled 404 case
          
          // Log product update
          logger.info(`Product updated: ${product.sku}`, { 
            product_id: product.id,
            user_id: req.user ? req.user.id : null
          });
          
          res.json(product);
        })
        .catch(error => {
          logger.error(`Error updating product ${req.params.id}: ${error.message}`, { stack: error.stack });
          next(error);
        });
    } catch (error) {
      logger.error(`Error updating product ${req.params.id}: ${error.message}`, { stack: error.stack });
      next(error);
    }
  }

  delete(req, res, next) {
    try {
      const { id } = req.params;
      
      // Verify product exists
      this.productService.getById(id)
        .then(existingProduct => {
          if (!existingProduct) {
            return res.status(404).json({ error: 'Product not found' });
          }
          
          return this.productService.delete(id)
            .then(() => {
              // Log product deletion
              logger.info(`Product deleted: ${existingProduct.sku}`, { 
                product_id: id,
                user_id: req.user ? req.user.id : null
              });
              
              res.status(204).send();
            });
        })
        .catch(error => {
          logger.error(`Error deleting product ${req.params.id}: ${error.message}`, { stack: error.stack });
          next(error);
        });
    } catch (error) {
      logger.error(`Error deleting product ${req.params.id}: ${error.message}`, { stack: error.stack });
      next(error);
    }
  }
}