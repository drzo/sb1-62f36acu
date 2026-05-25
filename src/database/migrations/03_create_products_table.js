export async function up(knex) {
  await knex.schema.createTable('products', table => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('sku').notNullable().unique();
    table.string('title').notNullable();
    table.text('description');
    table.decimal('price', 12, 2).notNullable();
    table.integer('quantity').defaultTo(0);
    table.enum('status', ['active', 'inactive']).defaultTo('active');
    table.jsonb('metadata');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('product_variants', table => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('product_id').references('id').inTable('products').onDelete('CASCADE');
    table.string('sku').notNullable().unique();
    table.string('title').notNullable();
    table.decimal('price', 12, 2).notNullable();
    table.integer('quantity').defaultTo(0);
    table.jsonb('attributes');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
  
  await knex.schema.createTable('product_images', table => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('product_id').references('id').inTable('products').onDelete('CASCADE');
    table.string('url').notNullable();
    table.integer('position').defaultTo(0);
    table.string('alt');
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  await knex.schema.dropTable('product_images');
  await knex.schema.dropTable('product_variants');
  await knex.schema.dropTable('products');
}