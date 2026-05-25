import knex from 'knex';
import { config } from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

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

// Ensure migrations table exists
async function ensureMigrationsTable() {
  const exists = await db.schema.hasTable('migrations');
  
  if (!exists) {
    await db.schema.createTable('migrations', table => {
      table.increments('id').primary();
      table.string('name').notNullable();
      table.timestamp('executed_at').defaultTo(db.fn.now());
    });
    console.log('Created migrations table');
  }
}

// Get executed migrations
async function getExecutedMigrations() {
  return db('migrations')
    .select('name')
    .then(rows => rows.map(row => row.name));
}

// Run migrations
async function runMigrations() {
  try {
    await ensureMigrationsTable();
    
    const executedMigrations = await getExecutedMigrations();
    const migrationsDir = path.join(__dirname);
    
    // Read all migration files
    const files = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.js') && file !== 'run.js')
      .sort();
    
    for (const file of files) {
      if (!executedMigrations.includes(file)) {
        const migrationPath = path.join(migrationsDir, file);
        const migration = await import(migrationPath);
        
        // Run the migration
        console.log(`Running migration: ${file}`);
        await migration.up(db);
        
        // Record the migration
        await db('migrations').insert({ name: file });
        console.log(`Completed migration: ${file}`);
      } else {
        console.log(`Skipping already executed migration: ${file}`);
      }
    }
    
    console.log('All migrations completed successfully');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await db.destroy();
  }
}

runMigrations();