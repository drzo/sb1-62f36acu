import { UserService } from '../services/user.service.js';
import { logger } from '../utils/logger.js';

export class AuthController {
  constructor() {
    this.userService = new UserService();
  }

  getAuthToken(req, res, next) {
    try {
      const { username, password } = req.body;
      
      this.userService.authenticate(username, password)
        .then(authResult => {
          if (!authResult) {
            return res.status(401).json({ error: 'Invalid credentials' });
          }
          
          // Log successful login
          logger.info(`User ${authResult.user.email} logged in successfully`);
          
          res.json({
            token: authResult.token,
            expires_at: authResult.expires_at
          });
        })
        .catch(error => {
          logger.error(`Authentication error: ${error.message}`, { stack: error.stack });
          next(error);
        });
    } catch (error) {
      logger.error(`Authentication error: ${error.message}`, { stack: error.stack });
      next(error);
    }
  }

  getAuthorizeLink(req, res, next) {
    try {
      const { source_id, channel_id, client_id } = req.query;
      
      if (!client_id) {
        return res.status(400).json({ error: 'client_id is required' });
      }
      
      // In a real implementation, we would:
      // 1. Validate the client_id
      // 2. Generate state/nonce for CSRF protection
      // 3. Store state in database or cache
      // 4. Generate the correct OAuth2 URL based on the integration type
      
      // For now, we'll just simulate the response
      const state = Math.random().toString(36).substring(2, 15);
      const baseUrl = 'https://example.com/oauth2/authorize';
      const authUrl = `${baseUrl}?client_id=${client_id}&response_type=code&state=${state}`;
      
      if (source_id) {
        // Log source authentication attempt
        logger.info(`OAuth2 authorization requested for source ${source_id}`);
      } else if (channel_id) {
        // Log channel authentication attempt
        logger.info(`OAuth2 authorization requested for channel ${channel_id}`);
      }
      
      res.json({
        authorization_url: authUrl
      });
    } catch (error) {
      logger.error(`OAuth2 authorization error: ${error.message}`, { stack: error.stack });
      next(error);
    }
  }
}