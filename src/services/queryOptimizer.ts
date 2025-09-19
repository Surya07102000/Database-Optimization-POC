import { typeormConnection } from '../database/typeorm-connection';
import { PerformanceMetrics } from '../entities/performance-metrics.entity';

export interface QueryTest {
  name: string;
  description: string;
  query: string;
  params?: any[];
  optimizationType: string;
}

export class QueryOptimizer {
  private testQueries: QueryTest[] = [
    {
      name: 'user_email_lookup',
      description: 'Find user by email',
      query: 'SELECT * FROM users WHERE email = $1',
      params: ['test@example.com'],
      optimizationType: 'btree_index'
    },
    {
      name: 'users_by_age_range',
      description: 'Find users in age range',
      query: 'SELECT * FROM users WHERE age BETWEEN $1 AND $2',
      params: [25, 35],
      optimizationType: 'btree_index'
    },
    {
      name: 'users_by_city',
      description: 'Find users by city',
      query: 'SELECT * FROM users WHERE city = $1',
      params: ['New York'],
      optimizationType: 'hash_index'
    },
    {
      name: 'users_by_location',
      description: 'Find users by city and country',
      query: 'SELECT * FROM users WHERE city = $1 AND country = $2',
      params: ['New York', 'United States'],
      optimizationType: 'composite_index'
    },
    {
      name: 'high_value_orders',
      description: 'Find orders with total amount > $1000',
      query: 'SELECT * FROM orders WHERE total_amount > $1',
      params: [1000],
      optimizationType: 'partial_index'
    },
    {
      name: 'products_by_category_price',
      description: 'Find products by category and price range',
      query: 'SELECT * FROM products WHERE category_id = $1 AND price BETWEEN $2 AND $3',
      params: [1, 50, 200],
      optimizationType: 'composite_index'
    },
    {
      name: 'orders_by_date_status',
      description: 'Find orders by date range and status',
      query: 'SELECT * FROM orders WHERE order_date >= $1 AND order_date <= $2 AND status = $3',
      params: ['2023-01-01', '2023-12-31', 'completed'],
      optimizationType: 'composite_index'
    },
    {
      name: 'high_rated_products',
      description: 'Find products with average rating >= 4',
      query: `
        SELECT p.*, AVG(r.rating) as avg_rating, COUNT(r.id) as review_count
        FROM products p
        LEFT JOIN reviews r ON p.id = r.product_id
        GROUP BY p.id
        HAVING AVG(r.rating) >= $1
        ORDER BY avg_rating DESC
      `,
      params: [4],
      optimizationType: 'aggregation_optimization'
    },
    {
      name: 'full_text_search',
      description: 'Full-text search in product descriptions',
      query: `
        SELECT * FROM products 
        WHERE to_tsvector('english', description) @@ plainto_tsquery('english', $1)
      `,
      params: ['wireless bluetooth'],
      optimizationType: 'gin_index'
    },
    {
      name: 'recent_orders',
      description: 'Find recent orders using BRIN index',
      query: 'SELECT * FROM orders WHERE order_date >= $1',
      params: ['2023-06-01'],
      optimizationType: 'brin_index'
    },
    {
      name: 'user_order_summary',
      description: 'Complex join query for user order summary',
      query: `
        SELECT 
          u.id, u.username, u.email,
          COUNT(o.id) as total_orders,
          SUM(o.total_amount) as total_spent,
          AVG(o.total_amount) as avg_order_value
        FROM users u
        LEFT JOIN orders o ON u.id = o.user_id
        WHERE u.age BETWEEN $1 AND $2
        GROUP BY u.id, u.username, u.email
        HAVING COUNT(o.id) > $3
        ORDER BY total_spent DESC
      `,
      params: [25, 45, 2],
      optimizationType: 'join_optimization'
    }
  ];

  async executeQueryWithMetrics(query: QueryTest): Promise<PerformanceMetrics> {
    const startTime = Date.now();
    
    try {
      // Execute the query with EXPLAIN ANALYZE
      const explainQuery = `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${query.query}`;
      const result = await typeormConnection.executeQuery(explainQuery, query.params);
      
      const endTime = Date.now();
      const executionTime = endTime - startTime;
      
      // Parse EXPLAIN ANALYZE result
      const plan = result[0]['QUERY PLAN'][0];
      const actualRows = plan.Plan?.['Actual Rows'] || 0;
      const indexUsed = this.checkIndexUsage(plan);
      
      const metrics = new PerformanceMetrics();
      metrics.query = query.query;
      metrics.executionTime = executionTime;
      metrics.rowsReturned = actualRows;
      metrics.indexUsed = indexUsed;
      metrics.optimizationType = query.optimizationType;
      metrics.timestamp = new Date();
      
      return metrics;
      
    } catch (error) {
      console.error(`Error executing query ${query.name}:`, error);
      throw error;
    }
  }

  private checkIndexUsage(plan: any): boolean {
    if (!plan.Plan) return false;
    
    const checkPlan = (node: any): boolean => {
      if (node['Index Name']) return true;
      if (node.Plans) {
        return node.Plans.some((subPlan: any) => checkPlan(subPlan));
      }
      return false;
    };
    
    return checkPlan(plan.Plan);
  }

  async runAllQueryTests(): Promise<PerformanceMetrics[]> {
    const results: PerformanceMetrics[] = [];
    
    console.log('Running all query performance tests...');
    
    for (const testQuery of this.testQueries) {
      console.log(`Testing: ${testQuery.name}`);
      try {
        const metrics = await this.executeQueryWithMetrics(testQuery);
        results.push(metrics);
        
        // Store metrics in database
        await this.storeMetrics(metrics);
        
      } catch (error) {
        console.error(`Failed to test ${testQuery.name}:`, error);
      }
    }
    
    return results;
  }

  async storeMetrics(metrics: PerformanceMetrics): Promise<void> {
    const manager = await typeormConnection.getManager();
    await manager.save(PerformanceMetrics, metrics);
  }

  async getPerformanceHistory(): Promise<PerformanceMetrics[]> {
    const manager = await typeormConnection.getManager();
    return await manager.find(PerformanceMetrics, {
      order: { timestamp: 'DESC' },
      take: 100
    });
  }

  async getQueryStats(): Promise<any[]> {
    const query = `
      SELECT 
        optimization_type,
        COUNT(*) as test_count,
        AVG(execution_time) as avg_execution_time,
        MIN(execution_time) as min_execution_time,
        MAX(execution_time) as max_execution_time,
        AVG(rows_returned) as avg_rows_returned,
        COUNT(CASE WHEN index_used THEN 1 END) as index_usage_count
      FROM performance_metrics
      GROUP BY optimization_type
      ORDER BY avg_execution_time
    `;
    
    return await typeormConnection.executeQuery(query);
  }

  async compareQueryPerformance(query: string, params: any[] = []): Promise<any> {
    // Get query plan without execution
    const explainQuery = `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${query}`;
    const result = await typeormConnection.executeQuery(explainQuery, params);
    
    return {
      plan: result[0]['QUERY PLAN'][0],
      query: query,
      params: params
    };
  }

  getTestQueries(): QueryTest[] {
    return this.testQueries;
  }

  async optimizeSlowQueries(): Promise<string[]> {
    const slowQueries = await typeormConnection.executeQuery(`
      SELECT DISTINCT query
      FROM performance_metrics
      WHERE execution_time > (
        SELECT AVG(execution_time) * 2
        FROM performance_metrics
      )
      ORDER BY execution_time DESC
    `);
    
    return slowQueries.map((row: any) => row.query);
  }
}
