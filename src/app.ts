import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

import { typeormConnection } from './database/typeorm-connection';
import { DataSeeder } from './services/dataSeeder';
import { IndexOptimizer } from './services/indexOptimizer';
import { QueryOptimizer } from './services/queryOptimizer';
import { PerformanceTester } from './services/performanceTester';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());

// Initialize services
const dataSeeder = new DataSeeder();
const indexOptimizer = new IndexOptimizer();
const queryOptimizer = new QueryOptimizer();
const performanceTester = new PerformanceTester();

// Routes
app.get('/', (req, res) => {
  res.json({
    message: 'Database Optimization POC API',
    version: '1.0.0',
    endpoints: {
      'GET /': 'API information',
      'POST /setup': 'Initialize database schema and sample data',
      'GET /stats': 'Get database statistics',
      'POST /indexes/create': 'Create optimization indexes',
      'DELETE /indexes': 'Drop all indexes',
      'GET /indexes': 'Get index usage statistics',
      'POST /queries/test': 'Run query performance tests',
      'GET /queries/stats': 'Get query performance statistics',
      'POST /performance/run': 'Run comprehensive performance test',
      'GET /performance/history': 'Get performance test history'
    }
  });
});

// Database setup
app.post('/setup', async (req, res) => {
  try {
    console.log('Setting up database...');
    
    // Create database if it doesn't exist
    await typeormConnection.createDatabase();
    
    // Initialize TypeORM connection
    await typeormConnection.initialize();
    
    // Test connection
    const connected = await typeormConnection.testConnection();
    if (!connected) {
      throw new Error('Failed to connect to database');
    }
    
    // Skip schema synchronization for now - assume tables exist
    console.log('Skipping schema synchronization - using existing tables');
    
    // Seed sample data if requested
    const { sampleSize, clearExisting } = req.body;
    
    // Clear existing data if requested
    if (clearExisting) {
      console.log('Clearing existing data...');
      await dataSeeder.truncateAllTables();
    }
    
    if (sampleSize && typeof sampleSize === 'number') {
      await dataSeeder.seedData(sampleSize);
    }
    
    res.json({
      success: true,
      message: 'Database setup completed successfully',
      sampleSize: sampleSize || 'No data seeded'
    });
    
  } catch (error) {
    console.error('Setup error:', error);
    res.status(500).json({
      success: false,
      message: 'Database setup failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Database statistics
app.get('/stats', async (req, res) => {
  try {
    const dataStats = await dataSeeder.getDataStats();
    
    // Get additional database statistics using TypeORM
    const dataSource = await typeormConnection.getDataSource();
    const tableStats = await dataSource.query(`
      SELECT 
        schemaname,
        tablename,
        attname,
        n_distinct,
        correlation
      FROM pg_stats
      WHERE schemaname = 'public'
      ORDER BY tablename, attname
    `);
    
    const indexStats = await dataSource.query(`
      SELECT 
        schemaname,
        tablename,
        indexname,
        indexdef
      FROM pg_indexes
      WHERE schemaname = 'public'
      ORDER BY tablename, indexname
    `);
    
    res.json({
      success: true,
      data: {
        dataStats,
        tableStats,
        indexStats
      }
    });
    
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve statistics',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Index management
app.post('/indexes/create', async (req, res) => {
  try {
    await indexOptimizer.createAllIndexes();
    await indexOptimizer.analyzeAllTables();
    
    res.json({
      success: true,
      message: 'All optimization indexes created successfully'
    });
    
  } catch (error) {
    console.error('Index creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create indexes',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

app.delete('/indexes', async (req, res) => {
  try {
    await indexOptimizer.dropAllIndexes();
    
    res.json({
      success: true,
      message: 'All indexes dropped successfully'
    });
    
  } catch (error) {
    console.error('Index deletion error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to drop indexes',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

app.get('/indexes', async (req, res) => {
  try {
    const usageStats = await indexOptimizer.getIndexUsage();
    const sizeStats = await indexOptimizer.getIndexSize();
    
    res.json({
      success: true,
      data: {
        usageStats,
        sizeStats
      }
    });
    
  } catch (error) {
    console.error('Index stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve index statistics',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Query optimization
app.post('/queries/test', async (req, res) => {
  try {
    const results = await queryOptimizer.runAllQueryTests();
    
    res.json({
      success: true,
      message: 'Query performance tests completed',
      results
    });
    
  } catch (error) {
    console.error('Query test error:', error);
    res.status(500).json({
      success: false,
      message: 'Query performance tests failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

app.get('/queries/stats', async (req, res) => {
  try {
    const stats = await queryOptimizer.getQueryStats();
    const history = await queryOptimizer.getPerformanceHistory();
    
    res.json({
      success: true,
      data: {
        stats,
        history
      }
    });
    
  } catch (error) {
    console.error('Query stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve query statistics',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Performance testing
app.post('/performance/run', async (req, res) => {
  try {
    console.log('Starting comprehensive performance test...');
    const results = await performanceTester.runComprehensiveTest();
    
    // Generate and save report
    const report = await performanceTester.generateReport(results);
    await performanceTester.saveReport(report);
    
    res.json({
      success: true,
      message: 'Comprehensive performance test completed',
      results,
      reportGenerated: true
    });
    
  } catch (error) {
    console.error('Performance test error:', error);
    res.status(500).json({
      success: false,
      message: 'Performance test failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

app.get('/performance/history', async (req, res) => {
  try {
    const history = await queryOptimizer.getPerformanceHistory();
    
    res.json({
      success: true,
      data: history
    });
    
  } catch (error) {
    console.error('Performance history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve performance history',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Error handling middleware
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: err.message
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found'
  });
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await typeormConnection.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Shutting down gracefully...');
  await typeormConnection.close();
  process.exit(0);
});

// Start server
app.listen(PORT, () => {
  console.log(`Database Optimization POC server running on port ${PORT}`);
  console.log(`API documentation available at http://localhost:${PORT}`);
});

export default app;
