import knex from 'knex';
import { config } from 'dotenv';
import bcryptjs from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { fileURLToPath } from 'url';
import path from 'path';

// Load environment variables
config();

// Get current file's directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize knex
const db = knex({
  client: 'pg',
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'stock2shop',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
  }
});

async function seedUsers() {
  // Check if users already exist
  const userCount = await db('users').count('id as count').first();
  
  if (parseInt(userCount.count) > 0) {
    console.log('Users already exist, skipping user seed');
    return;
  }
  
  console.log('Seeding users...');
  
  // Hash password
  const salt = await bcryptjs.genSalt(10);
  const adminPassword = await bcryptjs.hash('admin123', salt);
  const userPassword = await bcryptjs.hash('user123', salt);
  
  // Insert admin user
  const adminId = uuidv4();
  await db('users').insert({
    id: adminId,
    email: 'admin@stock2shop.com',
    first_name: 'Admin',
    last_name: 'User',
    password: adminPassword,
    status: 'active',
    created_at: new Date(),
    updated_at: new Date()
  });
  
  // Insert regular user
  const userId = uuidv4();
  await db('users').insert({
    id: userId,
    email: 'user@stock2shop.com',
    first_name: 'Regular',
    last_name: 'User',
    password: userPassword,
    status: 'active',
    created_at: new Date(),
    updated_at: new Date()
  });
  
  // Get role IDs
  const adminRole = await db('roles').where({ name: 'admin' }).first();
  const userRole = await db('roles').where({ name: 'user' }).first();
  
  // Assign roles
  if (adminRole) {
    await db('user_roles').insert({
      user_id: adminId,
      role_id: adminRole.id
    });
  }
  
  if (userRole) {
    await db('user_roles').insert({
      user_id: userId,
      role_id: userRole.id
    });
  }
  
  console.log('Users seeded successfully');
}

async function seedProducts() {
  // Check if products already exist
  const productCount = await db('products').count('id as count').first();
  
  if (parseInt(productCount.count) > 0) {
    console.log('Products already exist, skipping product seed');
    return;
  }
  
  console.log('Seeding products...');
  
  const products = [
    {
      id: uuidv4(),
      sku: 'TSHIRT-001',
      title: 'Classic Cotton T-Shirt',
      description: 'Comfortable 100% cotton t-shirt in classic design.',
      price: 19.99,
      quantity: 100,
      status: 'active',
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: uuidv4(),
      sku: 'JEANS-002',
      title: 'Slim Fit Jeans',
      description: 'Stylish slim fit jeans with stretch fabric for comfort.',
      price: 59.99,
      quantity: 50,
      status: 'active',
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: uuidv4(),
      sku: 'JACKET-003',
      title: 'Waterproof Hiking Jacket',
      description: 'Durable waterproof jacket perfect for hiking and outdoor activities.',
      price: 149.99,
      quantity: 25,
      status: 'active',
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: uuidv4(),
      sku: 'SNEAKER-004',
      title: 'Sports Running Sneakers',
      description: 'Lightweight running sneakers with cushioned soles.',
      price: 89.99,
      quantity: 40,
      status: 'active',
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: uuidv4(),
      sku: 'BAG-005',
      title: 'Leather Messenger Bag',
      description: 'Genuine leather messenger bag with multiple compartments.',
      price: 129.99,
      quantity: 15,
      status: 'active',
      created_at: new Date(),
      updated_at: new Date()
    }
  ];
  
  // Insert products
  for (const product of products) {
    const productId = product.id;
    await db('products').insert(product);
    
    // Create variants for the first two products
    if (product.sku === 'TSHIRT-001') {
      const variants = [
        {
          id: uuidv4(),
          product_id: productId,
          sku: 'TSHIRT-001-S',
          title: 'Small',
          price: 19.99,
          quantity: 30,
          attributes: JSON.stringify({ size: 'S', color: 'White' }),
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          id: uuidv4(),
          product_id: productId,
          sku: 'TSHIRT-001-M',
          title: 'Medium',
          price: 19.99,
          quantity: 40,
          attributes: JSON.stringify({ size: 'M', color: 'White' }),
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          id: uuidv4(),
          product_id: productId,
          sku: 'TSHIRT-001-L',
          title: 'Large',
          price: 19.99,
          quantity: 30,
          attributes: JSON.stringify({ size: 'L', color: 'White' }),
          created_at: new Date(),
          updated_at: new Date()
        }
      ];
      
      await db('product_variants').insert(variants);
      
      // Add images
      const images = [
        {
          id: uuidv4(),
          product_id: productId,
          url: 'https://example.com/images/tshirt-white-1.jpg',
          position: 0,
          alt: 'White t-shirt front view',
          created_at: new Date()
        },
        {
          id: uuidv4(),
          product_id: productId,
          url: 'https://example.com/images/tshirt-white-2.jpg',
          position: 1,
          alt: 'White t-shirt back view',
          created_at: new Date()
        }
      ];
      
      await db('product_images').insert(images);
    }
    
    if (product.sku === 'JEANS-002') {
      const variants = [
        {
          id: uuidv4(),
          product_id: productId,
          sku: 'JEANS-002-30',
          title: 'Size 30',
          price: 59.99,
          quantity: 15,
          attributes: JSON.stringify({ size: '30', color: 'Blue' }),
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          id: uuidv4(),
          product_id: productId,
          sku: 'JEANS-002-32',
          title: 'Size 32',
          price: 59.99,
          quantity: 20,
          attributes: JSON.stringify({ size: '32', color: 'Blue' }),
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          id: uuidv4(),
          product_id: productId,
          sku: 'JEANS-002-34',
          title: 'Size 34',
          price: 59.99,
          quantity: 15,
          attributes: JSON.stringify({ size: '34', color: 'Blue' }),
          created_at: new Date(),
          updated_at: new Date()
        }
      ];
      
      await db('product_variants').insert(variants);
      
      // Add images
      const images = [
        {
          id: uuidv4(),
          product_id: productId,
          url: 'https://example.com/images/jeans-blue-1.jpg',
          position: 0,
          alt: 'Blue jeans front view',
          created_at: new Date()
        },
        {
          id: uuidv4(),
          product_id: productId,
          url: 'https://example.com/images/jeans-blue-2.jpg',
          position: 1,
          alt: 'Blue jeans back view',
          created_at: new Date()
        }
      ];
      
      await db('product_images').insert(images);
    }
  }
  
  console.log('Products seeded successfully');
}

async function runSeeds() {
  try {
    // Run seeds
    await seedUsers();
    await seedProducts();
    
    console.log('All seeds completed successfully');
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await db.destroy();
  }
}

runSeeds();