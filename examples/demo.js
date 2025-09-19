#!/usr/bin/env node

/**
 * Demo script showing how to use the Database Optimization POC
 * This script demonstrates the complete optimization workflow
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runDemo() {
  console.log('🎯 Database Optimization POC Demo');
  console.log('==================================\n');

  try {
    // Step 1: Check API status
    console.log('1️⃣ Checking API status...');
    const statusResponse = await axios.get(`${BASE_URL}/`);
    console.log('✅ API is running');
    console.log(`   Available endpoints: ${Object.keys(statusResponse.data.endpoints).length}\n`);

    // Step 2: Setup database with sample data
    console.log('2️⃣ Setting up database with sample data...');
    const setupResponse = await axios.post(`${BASE_URL}/setup`, {
      sampleSize: 10000
    });
    console.log('✅ Database setup completed');
    console.log(`   ${setupResponse.data.message}\n`);

    // Step 3: Get initial database statistics
    console.log('3️⃣ Getting initial database statistics...');
    const statsResponse = await axios.get(`${BASE_URL}/stats`);
    console.log('✅ Database statistics retrieved');
    console.log('   Data counts:');
    statsResponse.data.data.dataStats.forEach(stat => {
      console.log(`     ${stat.table_name}: ${stat.row_count} rows`);
    });
    console.log();

    // Step 4: Run query tests without indexes
    console.log('4️⃣ Running query performance tests WITHOUT indexes...');
    const queryTestResponse = await axios.post(`${BASE_URL}/queries/test`);
    console.log('✅ Query tests completed');
    console.log(`   ${queryTestResponse.data.results.length} queries tested\n`);

    // Step 5: Create optimization indexes
    console.log('5️⃣ Creating optimization indexes...');
    const indexResponse = await axios.post(`${BASE_URL}/indexes/create`);
    console.log('✅ Optimization indexes created');
    console.log(`   ${indexResponse.data.message}\n`);

    // Step 6: Get index statistics
    console.log('6️⃣ Getting index usage statistics...');
    const indexStatsResponse = await axios.get(`${BASE_URL}/indexes`);
    console.log('✅ Index statistics retrieved');
    console.log(`   ${indexStatsResponse.data.data.usageStats.length} indexes created\n`);

    // Step 7: Run query tests with indexes
    console.log('7️⃣ Running query performance tests WITH indexes...');
    const queryTestWithIndexesResponse = await axios.post(`${BASE_URL}/queries/test`);
    console.log('✅ Query tests with indexes completed');
    console.log(`   ${queryTestWithIndexesResponse.data.results.length} queries tested\n`);

    // Step 8: Get query performance statistics
    console.log('8️⃣ Getting query performance statistics...');
    const queryStatsResponse = await axios.get(`${BASE_URL}/queries/stats`);
    console.log('✅ Query performance statistics retrieved');
    console.log('   Optimization type performance:');
    queryStatsResponse.data.data.stats.forEach(stat => {
      console.log(`     ${stat.optimization_type}: ${stat.avg_execution_time.toFixed(2)}ms avg`);
    });
    console.log();

    // Step 9: Run comprehensive performance test
    console.log('9️⃣ Running comprehensive performance test...');
    console.log('   This may take several minutes...');
    const performanceResponse = await axios.post(`${BASE_URL}/performance/run`);
    console.log('✅ Comprehensive performance test completed');
    console.log(`   ${performanceResponse.data.results.length} test scenarios completed`);
    console.log('   Performance report generated\n');

    // Step 10: Display summary
    console.log('🎉 Demo completed successfully!');
    console.log('\n📊 Summary of optimizations:');
    console.log('   - Database schema created with sample data');
    console.log('   - Multiple indexing strategies implemented');
    console.log('   - Query performance optimized');
    console.log('   - Comprehensive performance testing completed');
    console.log('   - Detailed report generated');
    console.log('\n📚 Check the generated performance report for detailed results');
    console.log('🔗 API documentation available at http://localhost:3000');

  } catch (error) {
    console.error('❌ Demo failed:', error.response?.data || error.message);
    console.log('\n🔧 Troubleshooting:');
    console.log('   1. Make sure the application is running (npm run dev)');
    console.log('   2. Check your database connection in .env file');
    console.log('   3. Ensure PostgreSQL is running and accessible');
    console.log('   4. Verify all dependencies are installed (npm install)');
  }
}

// Run the demo
runDemo();
