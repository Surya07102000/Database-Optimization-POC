import { DataSource, DataSourceOptions } from 'typeorm';
import dotenv from 'dotenv';

dotenv.config();

export interface DatabaseConfig {
  type: 'postgres' | 'mysql' | 'sqlite' | 'mariadb' | 'oracle' | 'mssql';
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
  synchronize: boolean;
  logging: boolean;
  entities: string[];
  migrations: string[];
  subscribers: string[];
  ssl?: boolean;
  extra?: any;
}

export const getDatabaseConfig = (): DataSourceOptions => {
  const dbType = (process.env.DB_TYPE || 'postgres') as 'postgres' | 'mysql' | 'sqlite' | 'mariadb' | 'oracle' | 'mssql';
  
  const baseConfig: DataSourceOptions = {
    type: dbType,
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'optimization_poc',
    username: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    synchronize: process.env.NODE_ENV === 'development',
    logging: process.env.NODE_ENV === 'development',
    entities: [__dirname + '/../entities/*.entity.ts'],
    migrations: [__dirname + '/../migrations/*.ts'],
    subscribers: [__dirname + '/../subscribers/*.subscriber.ts'],
  };

  // Database-specific configurations
  switch (dbType) {
    case 'postgres':
      return {
        ...baseConfig,
        ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
        extra: {
          max: parseInt(process.env.DB_POOL_MAX || '20'),
          idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT || '30000'),
          connectionTimeoutMillis: parseInt(process.env.DB_CONNECTION_TIMEOUT || '2000'),
        },
      } as any;
    
    case 'mysql':
    case 'mariadb':
      return {
        ...baseConfig,
        ssl: process.env.DB_SSL === 'true',
        extra: {
          connectionLimit: parseInt(process.env.DB_POOL_MAX || '20'),
          acquireTimeout: parseInt(process.env.DB_CONNECTION_TIMEOUT || '2000'),
          timeout: parseInt(process.env.DB_IDLE_TIMEOUT || '30000'),
        },
      } as any;
    
    case 'sqlite':
      return {
        ...baseConfig,
        database: process.env.DB_PATH || './database.sqlite',
      } as any;
    
    case 'mssql':
      return {
        ...baseConfig,
        options: {
          encrypt: process.env.DB_SSL === 'true',
          trustServerCertificate: true,
        },
        extra: {
          max: parseInt(process.env.DB_POOL_MAX || '20'),
          min: 0,
          idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT || '30000'),
        },
      } as any;
    
    default:
      return baseConfig;
  }
};

export const dbConfig: DatabaseConfig = {
  type: (process.env.DB_TYPE || 'postgres') as any,
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'optimization_poc',
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  synchronize: process.env.NODE_ENV === 'development',
  logging: process.env.NODE_ENV === 'development',
  entities: [],
  migrations: [],
  subscribers: [],
};

export const performanceConfig = {
  sampleSizes: [1000, 10000, 100000, 1000000],
  testIterations: parseInt(process.env.PERFORMANCE_TEST_ITERATIONS || '5'),
  warmupIterations: parseInt(process.env.PERFORMANCE_WARMUP_ITERATIONS || '2'),
};
