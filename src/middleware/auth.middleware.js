import jwt from 'jsonwebtoken';
import { UserService } from '../services/user.service.js';

export function authenticate(req, res, next) {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user from database
    const userService = new UserService();
    userService.getById(decoded.id)
      .then(user => {
        if (!user) {
          return res.status(401).json({ error: 'Invalid token' });
        }
        
        // Check if user is active
        if (user.status !== 'active') {
          return res.status(403).json({ error: 'User account is inactive or suspended' });
        }
        
        // Attach user to request
        req.user = user;
        
        next();
      })
      .catch(error => {
        next(error);
      });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    
    next(error);
  }
}

export function authorize(requiredPermissions) {
  return function(req, res, next) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
      }
      
      const userService = new UserService();
      userService.checkPermissions(req.user.id, requiredPermissions)
        .then(hasPermission => {
          if (!hasPermission) {
            return res.status(403).json({ error: 'Insufficient permissions' });
          }
          
          next();
        })
        .catch(error => {
          next(error);
        });
    } catch (error) {
      next(error);
    }
  };
}