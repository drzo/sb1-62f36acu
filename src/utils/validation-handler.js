/**
 * Validation Error Handler
 * Provides consistent validation error processing and user-friendly messages
 */

import { ValidationError } from '../errors/error-types.js';

export class ValidationHandler {
  /**
   * Handle Zod validation errors
   */
  static handleZodError(zodError) {
    const errors = zodError.errors.map(error => ({
      field: error.path.join('.'),
      message: this.getUserFriendlyMessage(error),
      code: error.code,
      value: error.received
    }));

    const mainError = new ValidationError('Validation failed');
    mainError.details = errors;
    mainError.statusCode = 400;
    
    return mainError;
  }

  /**
   * Convert Zod error codes to user-friendly messages
   */
  static getUserFriendlyMessage(error) {
    const field = error.path[error.path.length - 1] || 'field';
    
    switch (error.code) {
      case 'invalid_type':
        return `${field} must be a ${error.expected}`;
      
      case 'too_small':
        if (error.type === 'string') {
          return error.minimum === 1 
            ? `${field} is required`
            : `${field} must be at least ${error.minimum} characters`;
        }
        if (error.type === 'number') {
          return `${field} must be at least ${error.minimum}`;
        }
        if (error.type === 'array') {
          return `${field} must contain at least ${error.minimum} items`;
        }
        return `${field} is too small`;
      
      case 'too_big':
        if (error.type === 'string') {
          return `${field} must be no more than ${error.maximum} characters`;
        }
        if (error.type === 'number') {
          return `${field} must be no more than ${error.maximum}`;
        }
        if (error.type === 'array') {
          return `${field} must contain no more than ${error.maximum} items`;
        }
        return `${field} is too large`;
      
      case 'invalid_string':
        switch (error.validation) {
          case 'email':
            return `${field} must be a valid email address`;
          case 'url':
            return `${field} must be a valid URL`;
          case 'uuid':
            return `${field} must be a valid UUID`;
          case 'regex':
            return `${field} format is invalid`;
          default:
            return `${field} format is invalid`;
        }
      
      case 'invalid_enum_value':
        return `${field} must be one of: ${error.options.join(', ')}`;
      
      case 'unrecognized_keys':
        return `Unexpected fields: ${error.keys.join(', ')}`;
      
      case 'invalid_date':
        return `${field} must be a valid date`;
      
      case 'custom':
        return error.message || `${field} is invalid`;
      
      default:
        return error.message || `${field} is invalid`;
    }
  }

  /**
   * Handle business logic validation errors
   */
  static createBusinessValidationError(field, message, value = null) {
    const error = new ValidationError(message, field, value);
    error.type = 'business_validation';
    return error;
  }

  /**
   * Validate required fields
   */
  static validateRequired(data, requiredFields) {
    const errors = [];
    
    for (const field of requiredFields) {
      if (!data[field] || data[field] === '') {
        errors.push({
          field,
          message: `${field} is required`,
          code: 'required'
        });
      }
    }
    
    if (errors.length > 0) {
      const error = new ValidationError('Required fields missing');
      error.details = errors;
      throw error;
    }
  }

  /**
   * Validate field uniqueness (for database operations)
   */
  static async validateUnique(model, field, value, excludeId = null) {
    try {
      const query = { [field]: value };
      if (excludeId) {
        query.id = { $ne: excludeId };
      }
      
      const existing = await model.findOne(query);
      if (existing) {
        throw this.createBusinessValidationError(
          field,
          `${field} already exists`,
          value
        );
      }
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new ValidationError(`Failed to validate ${field} uniqueness`);
    }
  }

  /**
   * Validate relationships exist
   */
  static async validateExists(model, id, resourceName = 'Resource') {
    try {
      const resource = await model.findById(id);
      if (!resource) {
        throw this.createBusinessValidationError(
          'id',
          `${resourceName} not found`,
          id
        );
      }
      return resource;
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new ValidationError(`Failed to validate ${resourceName} existence`);
    }
  }

  /**
   * Validate permissions for user operations
   */
  static validatePermissions(user, requiredPermissions, resource = null) {
    if (!user) {
      throw new ValidationError('User authentication required');
    }

    const hasPermission = requiredPermissions.every(permission => {
      return user.permissions?.includes(permission);
    });

    if (!hasPermission) {
      throw this.createBusinessValidationError(
        'permissions',
        'Insufficient permissions for this operation',
        requiredPermissions
      );
    }
  }

  /**
   * Validate business rules
   */
  static validateBusinessRules(data, rules) {
    const errors = [];

    for (const rule of rules) {
      try {
        rule.validate(data);
      } catch (error) {
        errors.push({
          rule: rule.name,
          field: rule.field,
          message: error.message,
          code: 'business_rule_violation'
        });
      }
    }

    if (errors.length > 0) {
      const error = new ValidationError('Business rule validation failed');
      error.details = errors;
      throw error;
    }
  }
}

/**
 * Business Rule Base Class
 */
export class BusinessRule {
  constructor(name, field, validateFn) {
    this.name = name;
    this.field = field;
    this.validateFn = validateFn;
  }

  validate(data) {
    return this.validateFn(data);
  }
}

/**
 * Common Business Rules
 */
export const CommonBusinessRules = {
  /**
   * Price must be positive
   */
  positivePrice: new BusinessRule('positive_price', 'price', (data) => {
    if (data.price <= 0) {
      throw new Error('Price must be greater than 0');
    }
  }),

  /**
   * Quantity must not be negative
   */
  nonNegativeQuantity: new BusinessRule('non_negative_quantity', 'quantity', (data) => {
    if (data.quantity < 0) {
      throw new Error('Quantity cannot be negative');
    }
  }),

  /**
   * SKU must be unique format
   */
  validSKU: new BusinessRule('valid_sku', 'sku', (data) => {
    const skuPattern = /^[A-Z0-9-_]+$/;
    if (!skuPattern.test(data.sku)) {
      throw new Error('SKU must contain only letters, numbers, hyphens, and underscores');
    }
  }),

  /**
   * Discount percentage validation
   */
  validDiscount: new BusinessRule('valid_discount', 'discount', (data) => {
    if (data.discount < 0 || data.discount > 100) {
      throw new Error('Discount must be between 0 and 100 percent');
    }
  }),

  /**
   * Order status transition validation
   */
  validStatusTransition: new BusinessRule('valid_status_transition', 'status', (data) => {
    const validTransitions = {
      'pending': ['processing', 'cancelled'],
      'processing': ['completed', 'cancelled'],
      'completed': [],
      'cancelled': []
    };

    const currentStatus = data.currentStatus;
    const newStatus = data.status;

    if (!validTransitions[currentStatus]?.includes(newStatus)) {
      throw new Error(`Cannot transition from ${currentStatus} to ${newStatus}`);
    }
  })
};