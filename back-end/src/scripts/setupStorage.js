// src/scripts/setupStorage.js
const fs = require('fs');
const path = require('path');

// Define storage directories
const directories = [
  'uploads/properties',
  'uploads/profiles',
  'uploads/verifications',
  'uploads/temp',
  'uploads/properties/thumbnails',
  'uploads/properties/gallery',
  'uploads/documents',
];

// Root directory (backend folder)
const rootDir = path.join(__dirname, '../..');

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

// Helper function to log messages
const log = {
  info: (msg) => console.log(`${colors.blue}📁 ${msg}${colors.reset}`),
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  warning: (msg) => console.log(`${colors.yellow}⚠️ ${msg}${colors.reset}`),
  divider: () => console.log(`${colors.cyan}${'='.repeat(60)}${colors.reset}`),
};

// Function to create directory if it doesn't exist
const createDirectory = (dirPath) => {
  try {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
      log.success(`Created directory: ${path.relative(rootDir, dirPath)}`);
      return true;
    } else {
      log.info(`Directory already exists: ${path.relative(rootDir, dirPath)}`);
      return false;
    }
  } catch (error) {
    log.error(`Failed to create directory ${path.relative(rootDir, dirPath)}: ${error.message}`);
    return false;
  }
};

// Function to create .gitkeep file
const createGitKeep = (dirPath) => {
  try {
    const gitkeepPath = path.join(dirPath, '.gitkeep');
    if (!fs.existsSync(gitkeepPath)) {
      fs.writeFileSync(gitkeepPath, '# This file keeps the directory in git repository\n');
      log.success(`Created .gitkeep in: ${path.relative(rootDir, dirPath)}`);
      return true;
    } else {
      log.info(`.gitkeep already exists in: ${path.relative(rootDir, dirPath)}`);
      return false;
    }
  } catch (error) {
    log.error(`Failed to create .gitkeep in ${path.relative(rootDir, dirPath)}: ${error.message}`);
    return false;
  }
};

// Function to create .htaccess file for security (if needed)
const createHtaccess = (dirPath) => {
  try {
    const htaccessPath = path.join(dirPath, '.htaccess');
    if (!fs.existsSync(htaccessPath)) {
      const content = `# Protect files from direct access
Options -Indexes
<FilesMatch "\\.(php|php5|phtml|pl|cgi|py|sh|sql)$">
  Order Deny,Allow
  Deny from all
</FilesMatch>

# Prevent viewing of .htaccess and .gitkeep
<FilesMatch "^\\.(htaccess|gitkeep)$">
  Order Allow,Deny
  Deny from all
</FilesMatch>
`;
      fs.writeFileSync(htaccessPath, content);
      log.success(`Created .htaccess in: ${path.relative(rootDir, dirPath)}`);
      return true;
    }
  } catch (error) {
    log.warning(`Could not create .htaccess (not critical): ${error.message}`);
    return false;
  }
};

// Function to set directory permissions (Unix-like systems)
const setPermissions = (dirPath) => {
  try {
    if (process.platform !== 'win32') {
      fs.chmodSync(dirPath, 0o755);
      log.info(`Set permissions 755 for: ${path.relative(rootDir, dirPath)}`);
    }
  } catch (error) {
    log.warning(`Could not set permissions (not critical): ${error.message}`);
  }
};

// Main function to setup storage
const setupStorage = () => {
  console.log();
  log.divider();
  log.info('Starting Storage Setup...');
  log.divider();
  console.log();

  // Check if root directory exists
  if (!fs.existsSync(rootDir)) {
    log.error(`Root directory not found: ${rootDir}`);
    process.exit(1);
  }

  log.info(`Setting up storage in: ${rootDir}`);
  console.log();

  let successCount = 0;
  let errorCount = 0;

  // Create each directory and .gitkeep file
  directories.forEach((dir) => {
    const fullPath = path.join(rootDir, dir);
    
    // Create directory
    const dirCreated = createDirectory(fullPath);
    if (dirCreated) successCount++;
    
    // Create .gitkeep file
    const gitkeepCreated = createGitKeep(fullPath);
    if (gitkeepCreated) successCount++;
    
    // Set permissions (optional)
    setPermissions(fullPath);
    
    // Create .htaccess for security (optional, Apache only)
    if (dir.includes('uploads')) {
      createHtaccess(fullPath);
    }
    
    console.log();
  });

  // Create additional security files
  const uploadsPath = path.join(rootDir, 'uploads');
  const securityFile = path.join(uploadsPath, 'index.html');
  
  try {
    if (!fs.existsSync(securityFile)) {
      const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <title>Access Forbidden</title>
</head>
<body>
  <h1>Access Forbidden</h1>
  <p>You don't have permission to access this directory.</p>
</body>
</html>`;
      fs.writeFileSync(securityFile, htmlContent);
      log.success('Created security index.html in uploads folder');
      successCount++;
    }
  } catch (error) {
    log.warning(`Could not create security file: ${error.message}`);
  }

  // Summary
  console.log();
  log.divider();
  log.info('Storage Setup Summary');
  log.divider();
  console.log();
  
  if (errorCount === 0) {
    log.success(`✨ Storage setup completed successfully!`);
    log.info(`📁 Total directories created/verified: ${directories.length}`);
    log.info(`📄 .gitkeep files created: ${directories.length}`);
    log.info(`🔒 Security files added to uploads folder`);
    console.log();
    log.info('Directory structure created:');
    directories.forEach((dir) => {
      console.log(`   ${colors.green}✓${colors.reset} ${dir}/`);
    });
    console.log();
    log.info('Next steps:');
    log.info('1. Add uploads/ to your .gitignore file');
    log.info('2. Make sure to set proper file permissions');
    log.info('3. Configure multer to use these directories');
  } else {
    log.warning(`Setup completed with ${errorCount} errors`);
  }
  
  log.divider();
  console.log();
};

// Function to clean up storage (remove empty directories)
const cleanupStorage = () => {
  console.log();
  log.warning('Starting storage cleanup...');
  
  directories.forEach((dir) => {
    const fullPath = path.join(rootDir, dir);
    if (fs.existsSync(fullPath)) {
      const files = fs.readdirSync(fullPath);
      // Remove .gitkeep only if directory is empty except for .gitkeep
      if (files.length === 1 && files[0] === '.gitkeep') {
        // Keep the directory, just log it
        log.info(`Directory is empty (except .gitkeep): ${dir}`);
      } else if (files.length === 0) {
        log.info(`Directory is completely empty: ${dir}`);
      } else {
        log.info(`Directory contains ${files.length} files: ${dir}`);
      }
    }
  });
  
  log.success('Cleanup check completed');
};

// Run the setup if this script is executed directly
if (require.main === module) {
  try {
    setupStorage();
    
    // Optional: Run cleanup check
    if (process.argv.includes('--cleanup')) {
      cleanupStorage();
    }
  } catch (error) {
    log.error(`Storage setup failed: ${error.message}`);
    process.exit(1);
  }
}

// Export functions for use in other scripts
module.exports = {
  setupStorage,
  cleanupStorage,
  directories,
};