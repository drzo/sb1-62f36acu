export async function up(knex) {
  await knex.schema.createTable('roles', table => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('name').notNullable().unique();
    table.string('description');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('permissions', table => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('resource').notNullable();
    table.string('action').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());

    // Composite unique constraint
    table.unique(['resource', 'action']);
  });

  await knex.schema.createTable('role_permissions', table => {
    table.uuid('role_id').references('id').inTable('roles').onDelete('CASCADE');
    table.uuid('permission_id').references('id').inTable('permissions').onDelete('CASCADE');
    table.primary(['role_id', 'permission_id']);
  });
  
  await knex.schema.createTable('user_roles', table => {
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.uuid('role_id').references('id').inTable('roles').onDelete('CASCADE');
    table.primary(['user_id', 'role_id']);
  });

  // Insert default roles
  await knex('roles').insert([
    { name: 'admin', description: 'Administrator with full access' },
    { name: 'manager', description: 'Manager with access to most features' },
    { name: 'user', description: 'Regular user with limited access' }
  ]);

  // Insert default permissions
  const resources = ['products', 'orders', 'customers', 'channels', 'sources'];
  const actions = ['create', 'read', 'update', 'delete', 'list'];
  
  const permissions = [];
  for (const resource of resources) {
    for (const action of actions) {
      permissions.push({ resource, action });
    }
  }
  
  await knex('permissions').insert(permissions);
}

export async function down(knex) {
  await knex.schema.dropTable('user_roles');
  await knex.schema.dropTable('role_permissions');
  await knex.schema.dropTable('permissions');
  await knex.schema.dropTable('roles');
}