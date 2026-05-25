import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import db from '../config/database.js';

export class UserService {
  async create(userData) {
    // Hash password
    const salt = await bcryptjs.genSalt(10);
    const hashedPassword = await bcryptjs.hash(userData.password, salt);
    
    // Create user
    const [user] = await db('users').insert({
      id: uuidv4(),
      email: userData.email,
      first_name: userData.first_name,
      last_name: userData.last_name,
      password: hashedPassword,
      status: userData.status || 'active',
      created_at: new Date(),
      updated_at: new Date()
    }).returning(['id', 'email', 'first_name', 'last_name', 'status', 'created_at']);
    
    // If roles were specified, assign them
    if (userData.roles && userData.roles.length > 0) {
      const roleIds = await db('roles')
        .whereIn('name', userData.roles)
        .select('id');
      
      if (roleIds.length > 0) {
        const userRoles = roleIds.map(role => ({
          user_id: user.id,
          role_id: role.id
        }));
        
        await db('user_roles').insert(userRoles);
      }
    }
    
    return user;
  }
  
  async getById(id) {
    const user = await db('users')
      .where({ id })
      .first('id', 'email', 'first_name', 'last_name', 'status', 'last_login', 'created_at');
    
    if (!user) return null;
    
    // Get user roles
    const roles = await db('roles')
      .join('user_roles', 'roles.id', 'user_roles.role_id')
      .where('user_roles.user_id', id)
      .select('roles.id', 'roles.name', 'roles.description');
    
    user.roles = roles;
    
    return user;
  }
  
  async getByEmail(email) {
    return db('users')
      .where({ email })
      .first('id', 'email', 'first_name', 'last_name', 'password', 'status');
  }
  
  async authenticate(email, password) {
    // Get user with password
    const user = await this.getByEmail(email);
    
    if (!user) {
      return null;
    }
    
    // Check password
    const isPasswordValid = await bcryptjs.compare(password, user.password);
    
    if (!isPasswordValid) {
      return null;
    }
    
    // Update last login
    await db('users')
      .where({ id: user.id })
      .update({
        last_login: new Date(),
        updated_at: new Date()
      });
    
    // Generate token
    const token = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );
    
    delete user.password;
    
    return {
      user,
      token,
      expires_at: new Date(Date.now() + (24 * 60 * 60 * 1000)) // 24 hours from now
    };
  }
  
  async list(filters = {}) {
    const query = db('users')
      .select('id', 'email', 'first_name', 'last_name', 'status', 'last_login', 'created_at');
    
    if (filters.status) {
      query.where('status', filters.status);
    }
    
    if (filters.email) {
      query.where('email', 'like', `%${filters.email}%`);
    }
    
    // Apply pagination
    const page = parseInt(filters.page) || 1;
    const limit = parseInt(filters.limit) || 10;
    const offset = (page - 1) * limit;
    
    query.limit(limit).offset(offset);
    
    return query;
  }
  
  async update(id, userData) {
    const updateData = {
      ...userData,
      updated_at: new Date()
    };
    
    // If password is being updated, hash it
    if (updateData.password) {
      const salt = await bcryptjs.genSalt(10);
      updateData.password = await bcryptjs.hash(updateData.password, salt);
    }
    
    const [user] = await db('users')
      .where({ id })
      .update(updateData)
      .returning(['id', 'email', 'first_name', 'last_name', 'status', 'last_login', 'created_at']);
    
    // Update user roles if specified
    if (userData.roles) {
      // First, get role IDs
      const roleIds = await db('roles')
        .whereIn('name', userData.roles)
        .select('id');
      
      // Delete current user roles
      await db('user_roles')
        .where({ user_id: id })
        .delete();
      
      // Insert new user roles
      if (roleIds.length > 0) {
        const userRoles = roleIds.map(role => ({
          user_id: id,
          role_id: role.id
        }));
        
        await db('user_roles').insert(userRoles);
      }
    }
    
    return user;
  }
  
  async delete(id) {
    return db('users')
      .where({ id })
      .delete();
  }
  
  async checkPermissions(userId, requiredPermissions) {
    // Get all permissions for this user via their roles
    const permissions = await db('permissions')
      .join('role_permissions', 'permissions.id', 'role_permissions.permission_id')
      .join('user_roles', 'role_permissions.role_id', 'user_roles.role_id')
      .where('user_roles.user_id', userId)
      .select('permissions.resource', 'permissions.action');
    
    // Check if user has all required permissions
    for (const required of requiredPermissions) {
      const [resource, action] = required.split(':');
      
      const hasPermission = permissions.some(
        p => p.resource === resource && p.action === action
      );
      
      if (!hasPermission) {
        return false;
      }
    }
    
    return true;
  }
}