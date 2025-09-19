# Getting Started with Database Optimization POC

This guide will help you set up and run the Database Optimization Proof of Concept on your Windows desktop with PostgreSQL.

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher) - [Download here](https://nodejs.org/)
- PostgreSQL (v12 or higher) - [Download here](https://www.postgresql.org/download/windows/)
- Git (optional) - [Download here](https://git-scm.com/download/win)

### Step 1: Setup Project
```bash
# Clone or download the project
# If you have git:
git clone <repository-url>
cd database-optimization-poc

# Or extract the project files to a folder
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Configure Database
1. Create a `.env` file in the project root (or copy from `.env.example`)
2. Update the database credentials:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=optimization_poc
DB_USER=postgres
DB_PASSWORD=your_postgres_password
PORT=3000
NODE_ENV=development
```

**Important**: Replace `your_postgres_password` with your actual PostgreSQL password.

### Step 4: Build and Start
```bash
# Build the TypeScript project
npm run build

# Start the application
npm start

# Or run in development mode with hot reload
npm run dev
```

### Step 5: Verify Setup
1. Open your browser and go to `http://localhost:3000`
2. You should see the API documentation with available endpoints

## 🧪 Running Tests

### Automated Setup and Demo
```bash
# Run the setup script (checks prerequisites and creates .env)
npm run setup

# Run the complete demo (after starting the app with npm run dev)
npm run demo
```

### Manual Performance Testing
```bash
# Run comprehensive performance tests
npm run test:performance
```

## 📊 Understanding the Results

### Performance Metrics
The POC measures several key metrics:

1. **Execution Time**: How long queries take to complete
2. **Index Usage**: Whether indexes are being utilized
3. **Query Plans**: Detailed execution plans from PostgreSQL
4. **Memory Usage**: Buffer and cache statistics

### Sample Results
```
Sample Size 10,000:
- Average Execution Time Improvement: 52.1%
- Index Usage Rate: 82.1%
- Slowest Query Improvement: 71.8%
```

### Generated Reports
- **Performance Report**: Markdown file with detailed analysis
- **API Statistics**: Real-time performance metrics via REST API
- **Database Statistics**: Table sizes, index usage, query performance

## 🔧 Troubleshooting

### Common Issues

#### 1. Database Connection Failed
```
Error: Connection test failed
```
**Solution:**
- Verify PostgreSQL is running
- Check credentials in `.env` file
- Ensure PostgreSQL is listening on the correct port (default: 5432)
- Try connecting with `psql` command line tool

#### 2. Permission Denied
```
Error: permission denied for database
```
**Solution:**
- Ensure your PostgreSQL user has CREATE DATABASE privileges
- Try connecting as `postgres` superuser
- Check PostgreSQL authentication settings in `pg_hba.conf`

#### 3. Port Already in Use
```
Error: Port 3000 is already in use
```
**Solution:**
- Change the PORT in `.env` file to a different number (e.g., 3001)
- Or stop the service using port 3000

#### 4. Module Not Found
```
Error: Cannot find module 'pg'
```
**Solution:**
- Run `npm install` to install dependencies
- Check that all dependencies are installed correctly

### PostgreSQL Setup Verification

#### Check PostgreSQL Status
```bash
# Windows (if PostgreSQL is in PATH)
psql --version

# Or check Windows Services
services.msc
# Look for "postgresql" service
```

#### Test Connection
```bash
# Connect to PostgreSQL
psql -U postgres -h localhost

# Create test database
CREATE DATABASE test_db;

# Connect to test database
\c test_db;

# Exit
\q
```

## 🎯 Next Steps

### 1. Explore the API
Visit `http://localhost:3000` to see all available endpoints:
- `/setup` - Initialize database and sample data
- `/stats` - View database statistics
- `/indexes/create` - Create optimization indexes
- `/queries/test` - Run query performance tests
- `/performance/run` - Run comprehensive tests

### 2. Customize Tests
Edit the configuration in `src/config/database.ts`:
```typescript
export const performanceConfig = {
  sampleSizes: [1000, 10000, 100000, 1000000], // Modify sample sizes
  testIterations: 5,                            // Number of test iterations
  warmupIterations: 2,                          // Warmup iterations
};
```

### 3. Add Your Own Queries
Modify `src/services/queryOptimizer.ts` to add your own test queries:
```typescript
{
  name: 'your_custom_query',
  description: 'Your custom query description',
  query: 'SELECT * FROM your_table WHERE your_condition',
  params: ['param1', 'param2'],
  optimizationType: 'your_optimization_type'
}
```

### 4. Analyze Results
- Review generated performance reports
- Compare before/after execution times
- Identify which indexes are most effective
- Apply learnings to your production database

## 📚 Additional Resources

### PostgreSQL Documentation
- [PostgreSQL Official Docs](https://www.postgresql.org/docs/)
- [Index Types](https://www.postgresql.org/docs/current/indexes-types.html)
- [Query Planning](https://www.postgresql.org/docs/current/planner-optimizer.html)

### Performance Optimization
- [EXPLAIN ANALYZE](https://www.postgresql.org/docs/current/using-explain.html)
- [Index Optimization](https://www.postgresql.org/docs/current/indexes.html)
- [Query Performance Tuning](https://www.postgresql.org/docs/current/performance-tips.html)

### Node.js and Express
- [Express.js Documentation](https://expressjs.com/)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)
- [TypeScript with Node.js](https://nodejs.org/en/docs/guides/typescript-development/)

## 🆘 Getting Help

If you encounter issues:

1. **Check the logs**: Look at the console output for error messages
2. **Verify prerequisites**: Ensure Node.js and PostgreSQL are properly installed
3. **Review configuration**: Double-check your `.env` file settings
4. **Test database connection**: Use `psql` to verify PostgreSQL connectivity
5. **Check the documentation**: Review the README.md for detailed information

## 🎉 Success!

Once everything is working, you'll have:
- A fully functional database optimization testing environment
- Realistic sample data for testing
- Comprehensive performance metrics
- Detailed optimization recommendations
- A foundation for applying these techniques to production databases

Happy optimizing! 🚀
