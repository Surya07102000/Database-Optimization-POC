#!/usr/bin/env node

/**
 * Setup script for Database Optimization POC
 * This script helps initialize the project and database
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Database Optimization POC Setup');
console.log('===================================\n');

// Check if Node.js version is compatible
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);

if (majorVersion < 16) {
  console.error('❌ Node.js version 16 or higher is required');
  console.error(`   Current version: ${nodeVersion}`);
  process.exit(1);
}

console.log(`✅ Node.js version: ${nodeVersion}`);

// Check if PostgreSQL is available
try {
  execSync('psql --version', { stdio: 'pipe' });
  console.log('✅ PostgreSQL is available');
} catch (error) {
  console.error('❌ PostgreSQL is not available or not in PATH');
  console.error('   Please install PostgreSQL and ensure it\'s accessible from command line');
  process.exit(1);
}

// Create .env file if it doesn't exist
const envPath = path.join(__dirname, '..', '.env');
if (!fs.existsSync(envPath)) {
  const envContent = `# Database Configuration
# Supported types: postgres, mysql, mariadb, sqlite, mssql, oracle
DB_TYPE=postgres
DB_HOST=localhost
DB_PORT=5432
DB_NAME=optimization_poc
DB_USER=postgres
DB_PASSWORD=your_password_here

# SSL Configuration (optional)
DB_SSL=false

# Connection Pool Configuration (optional)
DB_POOL_MAX=20
DB_IDLE_TIMEOUT=30000
DB_CONNECTION_TIMEOUT=2000

# For SQLite only
# DB_PATH=./database.sqlite

# Application Configuration
PORT=3000
NODE_ENV=development

# Performance Testing Configuration
PERFORMANCE_TEST_ITERATIONS=5
PERFORMANCE_WARMUP_ITERATIONS=2
`;

  fs.writeFileSync(envPath, envContent);
  console.log('✅ Created .env file with default configuration');
  console.log('   Please update the database credentials in .env file');
  console.log('   Supported database types: postgres, mysql, mariadb, sqlite, mssql, oracle');
} else {
  console.log('✅ .env file already exists');
}

// Install dependencies
console.log('\n📦 Installing dependencies...');
try {
  execSync('npm install', { stdio: 'inherit' });
  console.log('✅ Dependencies installed successfully');
} catch (error) {
  console.error('❌ Failed to install dependencies');
  console.error(error.message);
  process.exit(1);
}

// Build the project
console.log('\n🔨 Building the project...');
try {
  execSync('npm run build', { stdio: 'inherit' });
  console.log('✅ Project built successfully');
} catch (error) {
  console.error('❌ Failed to build the project');
  console.error(error.message);
  process.exit(1);
}

console.log('\n🎉 Setup completed successfully!');
console.log('\n📋 Next steps:');
console.log('1. Update the database credentials in .env file');
console.log('2. Make sure PostgreSQL is running');
console.log('3. Start the application: npm run dev');
console.log('4. Visit http://localhost:3000 for API documentation');
console.log('5. Run performance tests: npm run test:performance');
console.log('\n📚 For more information, see README.md');
