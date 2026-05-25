import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Function to load and merge OpenAPI specs
export function setupSwagger(app) {
  try {
    // Load main OpenAPI document
    const mainSpec = YAML.load(path.join(__dirname, '../../openapi.yaml'));
    
    // Load and merge paths from paths directory
    const pathsDir = path.join(__dirname, '../../paths');
    if (fs.existsSync(pathsDir)) {
      const pathFiles = fs.readdirSync(pathsDir)
        .filter(file => file.endsWith('.yaml'));
      
      // Initialize paths object if not already exists
      mainSpec.paths = mainSpec.paths || {};
      
      // Load and merge each path file
      for (const file of pathFiles) {
        const filePath = path.join(pathsDir, file);
        const pathSpec = YAML.load(filePath);
        
        // Merge paths
        if (pathSpec.paths) {
          for (const [path, methods] of Object.entries(pathSpec.paths)) {
            mainSpec.paths[path] = {
              ...mainSpec.paths[path],
              ...methods
            };
          }
        }
      }
    }
    
    // Load and merge schemas from schemas directory
    const schemasDir = path.join(__dirname, '../../schemas');
    if (fs.existsSync(schemasDir)) {
      // Initialize components and schemas if they don't exist
      mainSpec.components = mainSpec.components || {};
      mainSpec.components.schemas = mainSpec.components.schemas || {};
      
      // Function to recursively process directories
      const processDir = (dir, relativePath = '') => {
        const files = fs.readdirSync(dir)
          .filter(file => file.endsWith('.yaml'));
        
        for (const file of files) {
          const filePath = path.join(dir, file);
          if (fs.statSync(filePath).isDirectory()) {
            // Process subdirectory
            processDir(filePath, path.join(relativePath, file));
          } else {
            // Load and merge schema file
            const schemaSpec = YAML.load(filePath);
            if (schemaSpec.components && schemaSpec.components.schemas) {
              for (const [schema, def] of Object.entries(schemaSpec.components.schemas)) {
                mainSpec.components.schemas[schema] = def;
              }
            }
          }
        }
      };
      
      processDir(schemasDir);
    }
    
    // Set up Swagger UI
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(mainSpec, {
      explorer: true,
      customCss: '.swagger-ui .topbar { display: none }',
      swaggerOptions: {
        docExpansion: 'none'
      }
    }));
    
    // Also expose the raw OpenAPI spec
    app.get('/api-spec', (req, res) => {
      res.json(mainSpec);
    });
    
  } catch (error) {
    console.error('Error setting up Swagger UI:', error);
  }
}