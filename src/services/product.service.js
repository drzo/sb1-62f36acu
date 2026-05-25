import { v4 as uuidv4 } from 'uuid';
import db from '../config/database.js';

export class ProductService {
  async create(productData) {
    const trx = await db.transaction();
    
    try {
      // Insert main product
      const [product] = await trx('products').insert({
        id: uuidv4(),
        sku: productData.sku,
        title: productData.title,
        description: productData.description,
        price: productData.price,
        quantity: productData.quantity || 0,
        status: productData.status || 'active',
        metadata: productData.metadata ? JSON.stringify(productData.metadata) : null,
        created_at: new Date(),
        updated_at: new Date()
      }).returning('*');
      
      // Insert variants if provided
      if (productData.variants && productData.variants.length > 0) {
        const variants = productData.variants.map(variant => ({
          id: uuidv4(),
          product_id: product.id,
          sku: variant.sku,
          title: variant.title,
          price: variant.price,
          quantity: variant.quantity || 0,
          attributes: variant.attributes ? JSON.stringify(variant.attributes) : null,
          created_at: new Date(),
          updated_at: new Date()
        }));
        
        await trx('product_variants').insert(variants);
      }
      
      // Insert images if provided
      if (productData.images && productData.images.length > 0) {
        const images = productData.images.map((image, index) => ({
          id: uuidv4(),
          product_id: product.id,
          url: image.url,
          position: image.position || index,
          alt: image.alt,
          created_at: new Date()
        }));
        
        await trx('product_images').insert(images);
      }
      
      await trx.commit();
      
      // Return complete product with variants and images
      return this.getById(product.id);
    } catch (error) {
      await trx.rollback();
      throw error;
    }
  }
  
  async getById(id) {
    // Get main product
    const product = await db('products')
      .where({ id })
      .first();
    
    if (!product) return null;
    
    // Get variants
    const variants = await db('product_variants')
      .where({ product_id: id })
      .orderBy('created_at');
    
    // Get images
    const images = await db('product_images')
      .where({ product_id: id })
      .orderBy('position');
    
    // Parse JSON fields
    product.metadata = product.metadata ? JSON.parse(product.metadata) : {};
    
    variants.forEach(variant => {
      variant.attributes = variant.attributes ? JSON.parse(variant.attributes) : {};
    });
    
    return {
      ...product,
      variants,
      images
    };
  }
  
  async list(filters = {}) {
    // Build base query for products
    const query = db('products')
      .select('*');
    
    // Apply filters
    if (filters.status) {
      query.where('status', filters.status);
    }
    
    if (filters.sku) {
      query.where('sku', 'like', `%${filters.sku}%`);
    }
    
    // Apply pagination
    const page = parseInt(filters.page) || 1;
    const limit = parseInt(filters.limit) || 10;
    const offset = (page - 1) * limit;
    
    query.limit(limit).offset(offset);
    
    // Execute query
    const products = await query;
    
    // Get variants and images for all products
    const productIds = products.map(product => product.id);
    
    let variants = [];
    let images = [];
    
    if (productIds.length > 0) {
      variants = await db('product_variants')
        .whereIn('product_id', productIds);
      
      images = await db('product_images')
        .whereIn('product_id', productIds)
        .orderBy('position');
    }
    
    // Group variants and images by product_id
    const variantsByProduct = variants.reduce((acc, variant) => {
      const productId = variant.product_id;
      if (!acc[productId]) {
        acc[productId] = [];
      }
      variant.attributes = variant.attributes ? JSON.parse(variant.attributes) : {};
      acc[productId].push(variant);
      return acc;
    }, {});
    
    const imagesByProduct = images.reduce((acc, image) => {
      const productId = image.product_id;
      if (!acc[productId]) {
        acc[productId] = [];
      }
      acc[productId].push(image);
      return acc;
    }, {});
    
    // Combine products with their variants and images
    const result = products.map(product => {
      product.metadata = product.metadata ? JSON.parse(product.metadata) : {};
      return {
        ...product,
        variants: variantsByProduct[product.id] || [],
        images: imagesByProduct[product.id] || []
      };
    });
    
    return result;
  }
  
  async update(id, productData) {
    const trx = await db.transaction();
    
    try {
      // Update main product
      const updateData = {
        ...productData,
        metadata: productData.metadata ? JSON.stringify(productData.metadata) : undefined,
        updated_at: new Date()
      };
      
      // Remove nested objects that should be updated separately
      delete updateData.variants;
      delete updateData.images;
      
      await trx('products')
        .where({ id })
        .update(updateData);
      
      // Update variants if provided
      if (productData.variants) {
        // Get existing variant IDs
        const existingVariants = await trx('product_variants')
          .where({ product_id: id })
          .select('id', 'sku');
        
        const existingVariantIds = existingVariants.map(v => v.id);
        const existingSkus = existingVariants.map(v => v.sku);
        
        // Identify variants to update, create, or delete
        const variantsToUpdate = [];
        const variantsToCreate = [];
        
        productData.variants.forEach(variant => {
          if (variant.id && existingVariantIds.includes(variant.id)) {
            // Update existing variant
            variantsToUpdate.push({
              id: variant.id,
              sku: variant.sku,
              title: variant.title,
              price: variant.price,
              quantity: variant.quantity,
              attributes: variant.attributes ? JSON.stringify(variant.attributes) : null,
              updated_at: new Date()
            });
          } else if (!variant.id && !existingSkus.includes(variant.sku)) {
            // Create new variant
            variantsToCreate.push({
              id: uuidv4(),
              product_id: id,
              sku: variant.sku,
              title: variant.title,
              price: variant.price,
              quantity: variant.quantity || 0,
              attributes: variant.attributes ? JSON.stringify(variant.attributes) : null,
              created_at: new Date(),
              updated_at: new Date()
            });
          }
        });
        
        // Identify variants to delete (not included in update)
        const updatedVariantIds = variantsToUpdate.map(v => v.id);
        const variantIdsToDelete = existingVariantIds.filter(
          id => !updatedVariantIds.includes(id)
        );
        
        // Execute updates
        if (variantsToDelete.length > 0) {
          await trx('product_variants')
            .whereIn('id', variantIdsToDelete)
            .delete();
        }
        
        for (const variant of variantsToUpdate) {
          await trx('product_variants')
            .where({ id: variant.id })
            .update(variant);
        }
        
        if (variantsToCreate.length > 0) {
          await trx('product_variants').insert(variantsToCreate);
        }
      }
      
      // Update images if provided
      if (productData.images) {
        // Delete existing images
        await trx('product_images')
          .where({ product_id: id })
          .delete();
        
        // Insert new images
        if (productData.images.length > 0) {
          const images = productData.images.map((image, index) => ({
            id: uuidv4(),
            product_id: id,
            url: image.url,
            position: image.position || index,
            alt: image.alt,
            created_at: new Date()
          }));
          
          await trx('product_images').insert(images);
        }
      }
      
      await trx.commit();
      
      // Return updated product
      return this.getById(id);
    } catch (error) {
      await trx.rollback();
      throw error;
    }
  }
  
  async delete(id) {
    // This will cascade delete variants and images due to foreign key constraints
    return db('products')
      .where({ id })
      .delete();
  }
}