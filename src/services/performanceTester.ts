import { typeormConnection } from '../database/typeorm-connection';
import { QueryOptimizer } from './queryOptimizer';
import { IndexOptimizer } from './indexOptimizer';
import { performanceConfig } from '../config/database';

export interface PerformanceTestResult {
  testName: string;
  sampleSize: number;
  iterations: number;
  results: {
    withoutIndexes: PerformanceMetrics[];
    withIndexes: PerformanceMetrics[];
  };
  improvements: {
    avgExecutionTimeImprovement: number;
    indexUsageRate: number;
    slowestQueryImprovement: number;
  };
}

import { PerformanceMetrics } from '../entities/performance-metrics.entity';

export class PerformanceTester {
  private queryOptimizer: QueryOptimizer;
  private indexOptimizer: IndexOptimizer;

  constructor() {
    this.queryOptimizer = new QueryOptimizer();
    this.indexOptimizer = new IndexOptimizer();
  }

  async runComprehensiveTest(): Promise<PerformanceTestResult[]> {
    const results: PerformanceTestResult[] = [];

    console.log('Starting comprehensive performance testing...');

    for (const sampleSize of performanceConfig.sampleSizes) {
      console.log(`\n=== Testing with sample size: ${sampleSize} ===`);
      
      const testResult = await this.runTestForSampleSize(sampleSize);
      results.push(testResult);
      
      // Clean up for next test
      await this.cleanup();
    }

    return results;
  }

  private async runTestForSampleSize(sampleSize: number): Promise<PerformanceTestResult> {
    const { DataSeeder } = await import('../services/dataSeeder');
    const dataSeeder = new DataSeeder();

    // Setup fresh data
    await this.setupTestEnvironment(sampleSize, dataSeeder);

    // Test without indexes
    console.log('Testing queries WITHOUT indexes...');
    const withoutIndexesResults = await this.runQueryTests();

    // Create indexes
    console.log('Creating optimization indexes...');
    await this.indexOptimizer.createAllIndexes();
    await this.indexOptimizer.analyzeAllTables();

    // Test with indexes
    console.log('Testing queries WITH indexes...');
    const withIndexesResults = await this.runQueryTests();

    // Calculate improvements
    const improvements = this.calculateImprovements(withoutIndexesResults, withIndexesResults);

    return {
      testName: `Sample Size ${sampleSize}`,
      sampleSize,
      iterations: performanceConfig.testIterations,
      results: {
        withoutIndexes: withoutIndexesResults,
        withIndexes: withIndexesResults
      },
      improvements
    };
  }

  private async setupTestEnvironment(sampleSize: number, dataSeeder: any): Promise<void> {
    // Clean existing data
    await this.cleanup();

    // Seed new data
    await dataSeeder.seedData(sampleSize);

    // Analyze tables for fresh statistics
    await this.indexOptimizer.analyzeAllTables();
  }

  private async runQueryTests(): Promise<PerformanceMetrics[]> {
    const allResults: PerformanceMetrics[] = [];

    for (let i = 0; i < performanceConfig.testIterations; i++) {
      console.log(`  Iteration ${i + 1}/${performanceConfig.testIterations}`);
      
      const iterationResults = await this.queryOptimizer.runAllQueryTests();
      allResults.push(...iterationResults);

      // Warm up for subsequent iterations
      if (i < performanceConfig.testIterations - 1) {
        await this.warmupDatabase();
      }
    }

    return allResults;
  }

  private async warmupDatabase(): Promise<void> {
    // Run a few simple queries to warm up the database cache
    const warmupQueries = [
      'SELECT COUNT(*) FROM users',
      'SELECT COUNT(*) FROM products',
      'SELECT COUNT(*) FROM orders'
    ];

    for (const query of warmupQueries) {
      await typeormConnection.executeQuery(query);
    }
  }

  private calculateImprovements(
    withoutIndexes: PerformanceMetrics[],
    withIndexes: PerformanceMetrics[]
  ) {
    // Group results by query for comparison
    const withoutIndexesMap = new Map<string, PerformanceMetrics[]>();
    const withIndexesMap = new Map<string, PerformanceMetrics[]>();

    withoutIndexes.forEach(result => {
      const query = result.query;
      if (!withoutIndexesMap.has(query)) {
        withoutIndexesMap.set(query, []);
      }
      withoutIndexesMap.get(query)!.push(result);
    });

    withIndexes.forEach(result => {
      const query = result.query;
      if (!withIndexesMap.has(query)) {
        withIndexesMap.set(query, []);
      }
      withIndexesMap.get(query)!.push(result);
    });

    let totalImprovement = 0;
    let improvementCount = 0;
    let indexUsageCount = 0;
    let totalTests = 0;
    let maxImprovement = 0;

    // Calculate improvements for each query
    for (const [query, withoutResults] of withoutIndexesMap) {
      const withResults = withIndexesMap.get(query);
      if (!withResults) continue;

      const avgWithout = this.calculateAverageExecutionTime(withoutResults);
      const avgWith = this.calculateAverageExecutionTime(withResults);

      if (avgWithout > 0) {
        const improvement = ((avgWithout - avgWith) / avgWithout) * 100;
        totalImprovement += improvement;
        improvementCount++;
        maxImprovement = Math.max(maxImprovement, improvement);
      }

      indexUsageCount += withResults.filter(r => r.indexUsed).length;
      totalTests += withResults.length;
    }

    return {
      avgExecutionTimeImprovement: improvementCount > 0 ? totalImprovement / improvementCount : 0,
      indexUsageRate: totalTests > 0 ? (indexUsageCount / totalTests) * 100 : 0,
      slowestQueryImprovement: maxImprovement
    };
  }

  private calculateAverageExecutionTime(results: PerformanceMetrics[]): number {
    if (results.length === 0) return 0;
    const total = results.reduce((sum, result) => sum + result.executionTime, 0);
    return total / results.length;
  }

  private async cleanup(): Promise<void> {
    try {
      await this.indexOptimizer.dropAllIndexes();
      
      const { DataSeeder } = await import('./dataSeeder');
      const dataSeeder = new DataSeeder();
      await dataSeeder.truncateAllTables();
      
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }

  async generateReport(results: PerformanceTestResult[]): Promise<string> {
    let report = '# Database Optimization Performance Report\n\n';
    
    report += `Generated on: ${new Date().toISOString()}\n`;
    report += `Test Iterations: ${performanceConfig.testIterations}\n`;
    report += `Warmup Iterations: ${performanceConfig.warmupIterations}\n\n`;

    for (const result of results) {
      report += `## ${result.testName}\n\n`;
      report += `**Sample Size:** ${result.sampleSize.toLocaleString()} records\n`;
      report += `**Average Execution Time Improvement:** ${result.improvements.avgExecutionTimeImprovement.toFixed(2)}%\n`;
      report += `**Index Usage Rate:** ${result.improvements.indexUsageRate.toFixed(2)}%\n`;
      report += `**Slowest Query Improvement:** ${result.improvements.slowestQueryImprovement.toFixed(2)}%\n\n`;
    }

    // Overall summary
    report += '## Overall Summary\n\n';
    const avgImprovement = results.reduce((sum, r) => sum + r.improvements.avgExecutionTimeImprovement, 0) / results.length;
    const avgIndexUsage = results.reduce((sum, r) => sum + r.improvements.indexUsageRate, 0) / results.length;

    report += `**Average Performance Improvement Across All Tests:** ${avgImprovement.toFixed(2)}%\n`;
    report += `**Average Index Usage Rate:** ${avgIndexUsage.toFixed(2)}%\n\n`;

    // Recommendations
    report += '## Recommendations\n\n';
    report += '1. **B-tree indexes** show significant improvement for range queries and sorting\n';
    report += '2. **Hash indexes** provide optimal performance for equality lookups\n';
    report += '3. **Composite indexes** are effective for multi-column WHERE clauses\n';
    report += '4. **Partial indexes** reduce storage overhead while maintaining performance\n';
    report += '5. **GIN indexes** are essential for full-text search capabilities\n';
    report += '6. **BRIN indexes** are suitable for time-series data with natural ordering\n\n';

    return report;
  }

  async saveReport(report: string): Promise<void> {
    const fs = await import('fs/promises');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `performance-report-${timestamp}.md`;
    
    await fs.writeFile(filename, report);
    console.log(`Performance report saved as: ${filename}`);
  }
}
