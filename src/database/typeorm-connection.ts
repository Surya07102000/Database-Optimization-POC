import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { getDatabaseConfig } from '../config/database';

// Import entities
import { User } from '../entities/user.entity';
import { Category } from '../entities/category.entity';
import { Product } from '../entities/product.entity';
import { Order } from '../entities/order.entity';
import { OrderItem } from '../entities/order-item.entity';
import { Review } from '../entities/review.entity';
import { PerformanceMetrics } from '../entities/performance-metrics.entity';

class TypeORMConnection {
  private dataSource: DataSource | null = null;

  async initialize(): Promise<void> {
    if (this.dataSource) {
      return;
    }

    try {
      const config = getDatabaseConfig();
      
      // Add entities to the config
      (config as any).entities = [
        User,
        Category,
        Product,
        Order,
        OrderItem,
        Review,
        PerformanceMetrics,
      ];

      this.dataSource = new DataSource(config);
      
      if (!this.dataSource.isInitialized) {
        await this.dataSource.initialize();
        console.log('✅ TypeORM DataSource initialized successfully');
      }
    } catch (error) {
      console.error('❌ Failed to initialize TypeORM DataSource:', error);
      throw error;
    }
  }

  async getDataSource(): Promise<DataSource> {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      await this.initialize();
    }
    return this.dataSource!;
  }

  async createDatabase(): Promise<void> {
    const config = getDatabaseConfig();
    const dbType = process.env.DB_TYPE || 'postgres';
    
    if (dbType === 'postgres') {
      // Connect to default postgres database first
      const tempConfig = {
        ...config,
        database: 'postgres',
      };
      
      const tempDataSource = new DataSource(tempConfig as any);
      await tempDataSource.initialize();
      
      try {
        // Check if database exists
        const result = await tempDataSource.query(
          'SELECT 1 FROM pg_database WHERE datname = $1',
          [config.database]
        );
        
        if (result.length === 0) {
          await tempDataSource.query(`CREATE DATABASE ${config.database}`);
          console.log(`Database ${config.database} created successfully`);
        } else {
          console.log(`Database ${config.database} already exists`);
        }
      } finally {
        await tempDataSource.destroy();
      }
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      const dataSource = await this.getDataSource();
      await dataSource.query('SELECT 1');
      console.log('✅ Database connection test successful');
      return true;
    } catch (error) {
      console.error('❌ Database connection test failed:', error);
      return false;
    }
  }

  async runMigrations(): Promise<void> {
    try {
      const dataSource = await this.getDataSource();
      const pendingMigrations = await dataSource.showMigrations();
      
      if (pendingMigrations) {
        console.log('🔄 Running pending migrations...');
        await dataSource.runMigrations();
        console.log('✅ Migrations completed successfully');
      } else {
        console.log('✅ No pending migrations');
      }
    } catch (error) {
      console.error('❌ Migration failed:', error);
      throw error;
    }
  }

  async synchronize(): Promise<void> {
    try {
      const dataSource = await this.getDataSource();
      console.log('🔄 Synchronizing database schema...');
      await dataSource.synchronize();
      console.log('✅ Database schema synchronized');
    } catch (error) {
      console.error('❌ Schema synchronization failed:', error);
      throw error;
    }
  }

  async close(): Promise<void> {
    if (this.dataSource && this.dataSource.isInitialized) {
      await this.dataSource.destroy();
      this.dataSource = null;
      console.log('✅ TypeORM DataSource closed');
    }
  }

  async getQueryRunner() {
    const dataSource = await this.getDataSource();
    return dataSource.createQueryRunner();
  }

  async executeQuery(query: string, parameters?: any[]): Promise<any> {
    const dataSource = await this.getDataSource();
    return await dataSource.query(query, parameters);
  }

  async getRepository<T>(entity: new () => T) {
    const dataSource = await this.getDataSource();
    return dataSource.getRepository(entity);
  }

  async getManager() {
    const dataSource = await this.getDataSource();
    return dataSource.manager;
  }
}

export const typeormConnection = new TypeORMConnection();
