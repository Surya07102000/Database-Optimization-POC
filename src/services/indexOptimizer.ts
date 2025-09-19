import { typeormConnection } from '../database/typeorm-connection';

export interface IndexStrategy {
  name: string;
  description: string;
  createQuery: string;
  dropQuery: string;
}

export class IndexOptimizer {
  private strategies: IndexStrategy[] = [
    {
      name: 'btree_user_email',
      description: 'B-tree index on user email for fast lookups',
      createQuery: 'CREATE INDEX CONCURRENTLY idx_users_email_btree ON users USING btree (email)',
      dropQuery: 'DROP INDEX IF EXISTS idx_users_email_btree'
    },
    {
      name: 'btree_user_age',
      description: 'B-tree index on user age for range queries',
      createQuery: 'CREATE INDEX CONCURRENTLY idx_users_age_btree ON users USING btree (age)',
      dropQuery: 'DROP INDEX IF EXISTS idx_users_age_btree'
    },
    {
      name: 'hash_user_city',
      description: 'Hash index on user city for equality lookups',
      createQuery: 'CREATE INDEX CONCURRENTLY idx_users_city_hash ON users USING hash (city)',
      dropQuery: 'DROP INDEX IF EXISTS idx_users_city_hash'
    },
    {
      name: 'composite_user_location',
      description: 'Composite index on city and country',
      createQuery: 'CREATE INDEX CONCURRENTLY idx_users_location_composite ON users USING btree (city, country)',
      dropQuery: 'DROP INDEX IF EXISTS idx_users_location_composite'
    },
    {
      name: 'partial_high_value_orders',
      description: 'Partial index on high-value orders (>$1000)',
      createQuery: 'CREATE INDEX CONCURRENTLY idx_orders_high_value_partial ON orders USING btree ("totalAmount") WHERE "totalAmount" > 1000',
      dropQuery: 'DROP INDEX IF EXISTS idx_orders_high_value_partial'
    },
    {
      name: 'btree_product_category_price',
      description: 'B-tree index on product category and price',
      createQuery: 'CREATE INDEX CONCURRENTLY idx_products_category_price ON products USING btree ("categoryId", price)',
      dropQuery: 'DROP INDEX IF EXISTS idx_products_category_price'
    },
    {
      name: 'btree_order_date_status',
      description: 'B-tree index on order date and status',
      createQuery: 'CREATE INDEX CONCURRENTLY idx_orders_date_status ON orders USING btree ("orderDate", status)',
      dropQuery: 'DROP INDEX IF EXISTS idx_orders_date_status'
    },
    {
      name: 'btree_review_rating',
      description: 'B-tree index on review rating',
      createQuery: 'CREATE INDEX CONCURRENTLY idx_reviews_rating ON reviews USING btree (rating)',
      dropQuery: 'DROP INDEX IF EXISTS idx_reviews_rating'
    },
    {
      name: 'gin_product_description',
      description: 'GIN index on product description for full-text search',
      createQuery: 'CREATE INDEX CONCURRENTLY idx_products_description_gin ON products USING gin (to_tsvector(\'english\', description))',
      dropQuery: 'DROP INDEX IF EXISTS idx_products_description_gin'
    },
    {
      name: 'brin_order_date',
      description: 'BRIN index on order date for time-series data',
      createQuery: 'CREATE INDEX CONCURRENTLY idx_orders_date_brin ON orders USING brin ("orderDate")',
      dropQuery: 'DROP INDEX IF EXISTS idx_orders_date_brin'
    }
  ];

  async createIndex(strategy: IndexStrategy): Promise<void> {
    try {
      console.log(`Creating index: ${strategy.name}`);
      await typeormConnection.executeQuery(strategy.createQuery);
      console.log(`Index ${strategy.name} created successfully`);
    } catch (error) {
      console.error(`Error creating index ${strategy.name}:`, error);
      throw error;
    }
  }

  async dropIndex(strategy: IndexStrategy): Promise<void> {
    try {
      console.log(`Dropping index: ${strategy.name}`);
      await typeormConnection.executeQuery(strategy.dropQuery);
      console.log(`Index ${strategy.name} dropped successfully`);
    } catch (error) {
      console.error(`Error dropping index ${strategy.name}:`, error);
      throw error;
    }
  }

  async createAllIndexes(): Promise<void> {
    console.log('Creating all optimization indexes...');
    for (const strategy of this.strategies) {
      await this.createIndex(strategy);
    }
    console.log('All indexes created successfully');
  }

  async dropAllIndexes(): Promise<void> {
    console.log('Dropping all optimization indexes...');
    for (const strategy of this.strategies) {
      await this.dropIndex(strategy);
    }
    console.log('All indexes dropped successfully');
  }

  async getIndexUsage(): Promise<any[]> {
    const query = `
      SELECT 
        schemaname,
        tablename,
        indexname,
        idx_tup_read,
        idx_tup_fetch,
        idx_scan
      FROM pg_stat_user_indexes
      WHERE schemaname = 'public'
      ORDER BY idx_scan DESC
    `;
    
    return await typeormConnection.executeQuery(query);
  }

  async analyzeTable(tableName: string): Promise<void> {
    await typeormConnection.executeQuery(`ANALYZE ${tableName}`);
    console.log(`Table ${tableName} analyzed successfully`);
  }

  async analyzeAllTables(): Promise<void> {
    const tables = ['users', 'categories', 'products', 'orders', 'order_items', 'reviews'];
    
    for (const table of tables) {
      await this.analyzeTable(table);
    }
    
    console.log('All tables analyzed successfully');
  }

  getStrategies(): IndexStrategy[] {
    return this.strategies;
  }

  async getIndexSize(): Promise<any[]> {
    const query = `
      SELECT 
        schemaname,
        tablename,
        indexname,
        pg_size_pretty(pg_relation_size(indexrelid)) as index_size
      FROM pg_stat_user_indexes
      WHERE schemaname = 'public'
      ORDER BY pg_relation_size(indexrelid) DESC
    `;
    
    return await typeormConnection.executeQuery(query);
  }
}
