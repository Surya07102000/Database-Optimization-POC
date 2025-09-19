import { typeormConnection } from '../database/typeorm-connection';

export interface SchemaOptimization {
  name: string;
  description: string;
  type: 'normalization' | 'denormalization' | 'partitioning' | 'constraint_optimization';
  createQuery: string;
  dropQuery: string;
  benefits: string[];
}

export class SchemaOptimizer {
  private optimizations: SchemaOptimization[] = [
    {
      name: 'denormalized_user_summary',
      description: 'Create denormalized user summary table for faster analytics',
      type: 'denormalization',
      createQuery: `
        CREATE TABLE user_summary AS
        SELECT 
          u.id,
          u.username,
          u.email,
          u.first_name,
          u.last_name,
          u.city,
          u.country,
          COUNT(o.id) as total_orders,
          COALESCE(SUM(o.total_amount), 0) as total_spent,
          COALESCE(AVG(o.total_amount), 0) as avg_order_value,
          MAX(o.order_date) as last_order_date
        FROM users u
        LEFT JOIN orders o ON u.id = o.user_id
        GROUP BY u.id, u.username, u.email, u.first_name, u.last_name, u.city, u.country
      `,
      dropQuery: 'DROP TABLE IF EXISTS user_summary',
      benefits: [
        'Faster analytics queries',
        'Reduced JOIN operations',
        'Pre-calculated aggregations'
      ]
    },
    {
      name: 'partitioned_orders_by_date',
      description: 'Partition orders table by order date for better performance',
      type: 'partitioning',
      createQuery: `
        -- Create partitioned orders table
        CREATE TABLE orders_partitioned (
          LIKE orders INCLUDING ALL
        ) PARTITION BY RANGE (order_date);

        -- Create partitions for different years
        CREATE TABLE orders_2020 PARTITION OF orders_partitioned
          FOR VALUES FROM ('2020-01-01') TO ('2021-01-01');
        CREATE TABLE orders_2021 PARTITION OF orders_partitioned
          FOR VALUES FROM ('2021-01-01') TO ('2022-01-01');
        CREATE TABLE orders_2022 PARTITION OF orders_partitioned
          FOR VALUES FROM ('2022-01-01') TO ('2023-01-01');
        CREATE TABLE orders_2023 PARTITION OF orders_partitioned
          FOR VALUES FROM ('2023-01-01') TO ('2024-01-01');
        CREATE TABLE orders_2024 PARTITION OF orders_partitioned
          FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
      `,
      dropQuery: 'DROP TABLE IF EXISTS orders_partitioned CASCADE',
      benefits: [
        'Faster queries on date ranges',
        'Better maintenance and archiving',
        'Parallel query execution'
      ]
    },
    {
      name: 'materialized_view_product_stats',
      description: 'Create materialized view for product statistics',
      type: 'denormalization',
      createQuery: `
        CREATE MATERIALIZED VIEW product_stats AS
        SELECT 
          p.id,
          p.name,
          p.price,
          p.category_id,
          c.name as category_name,
          COUNT(r.id) as review_count,
          COALESCE(AVG(r.rating), 0) as avg_rating,
          COUNT(oi.id) as order_count,
          COALESCE(SUM(oi.quantity), 0) as total_sold,
          COALESCE(SUM(oi.total_price), 0) as total_revenue
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        LEFT JOIN reviews r ON p.id = r.product_id
        LEFT JOIN order_items oi ON p.id = oi.product_id
        GROUP BY p.id, p.name, p.price, p.category_id, c.name
      `,
      dropQuery: 'DROP MATERIALIZED VIEW IF EXISTS product_stats',
      benefits: [
        'Pre-computed aggregations',
        'Faster reporting queries',
        'Reduced CPU load on main tables'
      ]
    },
    {
      name: 'optimized_constraints',
      description: 'Add optimized constraints for data integrity and performance',
      type: 'constraint_optimization',
      createQuery: `
        -- Add check constraints for better data validation
        ALTER TABLE users ADD CONSTRAINT chk_users_age CHECK (age >= 18 AND age <= 120);
        ALTER TABLE products ADD CONSTRAINT chk_products_price CHECK (price > 0);
        ALTER TABLE orders ADD CONSTRAINT chk_orders_amount CHECK (total_amount >= 0);
        ALTER TABLE order_items ADD CONSTRAINT chk_order_items_quantity CHECK (quantity > 0);
        
        -- Add unique constraints where appropriate
        CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique ON users (email);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_unique ON users (username);
      `,
      dropQuery: `
        ALTER TABLE users DROP CONSTRAINT IF EXISTS chk_users_age;
        ALTER TABLE products DROP CONSTRAINT IF EXISTS chk_products_price;
        ALTER TABLE orders DROP CONSTRAINT IF EXISTS chk_orders_amount;
        ALTER TABLE order_items DROP CONSTRAINT IF EXISTS chk_order_items_quantity;
        DROP INDEX IF EXISTS idx_users_email_unique;
        DROP INDEX IF EXISTS idx_users_username_unique;
      `,
      benefits: [
        'Better data integrity',
        'Query optimizer hints',
        'Automatic index creation for unique constraints'
      ]
    },
    {
      name: 'normalized_product_categories',
      description: 'Further normalize product categories for better data organization',
      type: 'normalization',
      createQuery: `
        -- Create category attributes table for better normalization
        CREATE TABLE category_attributes (
          id SERIAL PRIMARY KEY,
          category_id INTEGER REFERENCES categories(id),
          attribute_name VARCHAR(50) NOT NULL,
          attribute_value VARCHAR(200) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        -- Create category hierarchy view
        CREATE VIEW category_hierarchy AS
        WITH RECURSIVE category_tree AS (
          SELECT id, name, parent_id, 0 as level, ARRAY[id] as path
          FROM categories WHERE parent_id IS NULL
          UNION ALL
          SELECT c.id, c.name, c.parent_id, ct.level + 1, ct.path || c.id
          FROM categories c
          JOIN category_tree ct ON c.parent_id = ct.id
        )
        SELECT * FROM category_tree;
      `,
      dropQuery: `
        DROP VIEW IF EXISTS category_hierarchy;
        DROP TABLE IF EXISTS category_attributes;
      `,
      benefits: [
        'Better data organization',
        'Flexible category attributes',
        'Hierarchical category queries'
      ]
    }
  ];

  async applyOptimization(optimization: SchemaOptimization): Promise<void> {
    try {
      console.log(`Applying schema optimization: ${optimization.name}`);
      await typeormConnection.executeQuery(optimization.createQuery);
      console.log(`Schema optimization ${optimization.name} applied successfully`);
    } catch (error) {
      console.error(`Error applying optimization ${optimization.name}:`, error);
      throw error;
    }
  }

  async removeOptimization(optimization: SchemaOptimization): Promise<void> {
    try {
      console.log(`Removing schema optimization: ${optimization.name}`);
      await typeormConnection.executeQuery(optimization.dropQuery);
      console.log(`Schema optimization ${optimization.name} removed successfully`);
    } catch (error) {
      console.error(`Error removing optimization ${optimization.name}:`, error);
      throw error;
    }
  }

  async applyAllOptimizations(): Promise<void> {
    console.log('Applying all schema optimizations...');
    for (const optimization of this.optimizations) {
      await this.applyOptimization(optimization);
    }
    console.log('All schema optimizations applied successfully');
  }

  async removeAllOptimizations(): Promise<void> {
    console.log('Removing all schema optimizations...');
    // Remove in reverse order to handle dependencies
    for (const optimization of this.optimizations.reverse()) {
      await this.removeOptimization(optimization);
    }
    console.log('All schema optimizations removed successfully');
  }

  async refreshMaterializedViews(): Promise<void> {
    try {
      await typeormConnection.executeQuery('REFRESH MATERIALIZED VIEW product_stats');
      console.log('Materialized views refreshed successfully');
    } catch (error) {
      console.error('Error refreshing materialized views:', error);
    }
  }

  async getSchemaStatistics(): Promise<any[]> {
    const query = `
      SELECT 
        schemaname,
        tablename,
        pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size,
        pg_total_relation_size(schemaname||'.'||tablename) as size_bytes
      FROM pg_tables
      WHERE schemaname = 'public'
      ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
    `;
    
    return await typeormConnection.executeQuery(query);
  }

  async getPartitionStatistics(): Promise<any[]> {
    const query = `
      SELECT 
        schemaname,
        tablename,
        pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size,
        pg_total_relation_size(schemaname||'.'||tablename) as size_bytes
      FROM pg_tables
      WHERE schemaname = 'public' AND tablename LIKE '%_partitioned%'
      ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
    `;
    
    return await typeormConnection.executeQuery(query);
  }

  async analyzeSchemaPerformance(): Promise<any> {
    const queries = [
      {
        name: 'user_summary_query',
        query: 'SELECT * FROM user_summary WHERE total_spent > 1000 LIMIT 100'
      },
      {
        name: 'partitioned_orders_query',
        query: 'SELECT * FROM orders_partitioned WHERE order_date >= \'2023-01-01\' LIMIT 100'
      },
      {
        name: 'product_stats_query',
        query: 'SELECT * FROM product_stats WHERE avg_rating >= 4.0 LIMIT 100'
      },
      {
        name: 'category_hierarchy_query',
        query: 'SELECT * FROM category_hierarchy WHERE level = 1'
      }
    ];

    const results = [];

    for (const test of queries) {
      try {
        const startTime = Date.now();
        const explainQuery = `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${test.query}`;
        const result = await typeormConnection.executeQuery(explainQuery);
        const endTime = Date.now();
        
        results.push({
          query_name: test.name,
          execution_time: endTime - startTime,
          plan: result.rows[0]['QUERY PLAN'][0]
        });
      } catch (error) {
        console.error(`Error analyzing ${test.name}:`, error);
      }
    }

    return results;
  }

  getOptimizations(): SchemaOptimization[] {
    return this.optimizations;
  }

  async getOptimizationBenefits(): Promise<any[]> {
    const benefits = [];
    
    for (const optimization of this.optimizations) {
      const analysis = await this.analyzeSchemaPerformance();
      benefits.push({
        optimization_name: optimization.name,
        type: optimization.type,
        benefits: optimization.benefits,
        performance_impact: analysis.find((a: any) => a.query_name.includes(optimization.name.split('_')[0]))
      });
    }
    
    return benefits;
  }
}
