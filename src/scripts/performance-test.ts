#!/usr/bin/env node

/**
 * Standalone performance testing script
 * Run this script to execute comprehensive database optimization tests
 */

import dotenv from 'dotenv';
import { typeormConnection } from '../database/typeorm-connection';
import { DataSeeder } from '../services/dataSeeder';
import { PerformanceTester } from '../services/performanceTester';

// Load environment variables
dotenv.config();

async function main() {
  console.log('🚀 Starting Database Optimization Performance Test');
  console.log('================================================\n');

  try {
    // Initialize services
    const dataSeeder = new DataSeeder();
    const performanceTester = new PerformanceTester();

    // Setup database
    console.log('📊 Setting up database...');
    await typeormConnection.createDatabase();
    await typeormConnection.initialize();
    await typeormConnection.testConnection();
    await typeormConnection.synchronize();
    console.log('✅ Database setup completed\n');

    // Run comprehensive performance test
    console.log('🧪 Running comprehensive performance test...');
    const results = await performanceTester.runComprehensiveTest();

    // Generate and save report
    console.log('📝 Generating performance report...');
    const report = await performanceTester.generateReport(results);
    await performanceTester.saveReport(report);

    // Display summary
    console.log('\n📈 Performance Test Summary');
    console.log('==========================');
    
    results.forEach(result => {
      console.log(`\n${result.testName}:`);
      console.log(`  Sample Size: ${result.sampleSize.toLocaleString()} records`);
      console.log(`  Avg Execution Time Improvement: ${result.improvements.avgExecutionTimeImprovement.toFixed(2)}%`);
      console.log(`  Index Usage Rate: ${result.improvements.indexUsageRate.toFixed(2)}%`);
      console.log(`  Slowest Query Improvement: ${result.improvements.slowestQueryImprovement.toFixed(2)}%`);
    });

    // Overall summary
    const avgImprovement = results.reduce((sum, r) => sum + r.improvements.avgExecutionTimeImprovement, 0) / results.length;
    const avgIndexUsage = results.reduce((sum, r) => sum + r.improvements.indexUsageRate, 0) / results.length;

    console.log('\n🎯 Overall Results:');
    console.log(`  Average Performance Improvement: ${avgImprovement.toFixed(2)}%`);
    console.log(`  Average Index Usage Rate: ${avgIndexUsage.toFixed(2)}%`);

    console.log('\n✅ Performance test completed successfully!');
    console.log('📄 Detailed report has been generated and saved.');

  } catch (error) {
    console.error('❌ Performance test failed:', error);
    process.exit(1);
  } finally {
    await typeormConnection.close();
  }
}

// Run the main function
main().catch(console.error);
