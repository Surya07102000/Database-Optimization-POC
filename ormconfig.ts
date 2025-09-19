import { DataSource } from 'typeorm';
import { getDatabaseConfig } from './src/config/database';

// Import entities
import { User } from './src/entities/user.entity';
import { Category } from './src/entities/category.entity';
import { Product } from './src/entities/product.entity';
import { Order } from './src/entities/order.entity';
import { OrderItem } from './src/entities/order-item.entity';
import { Review } from './src/entities/review.entity';
import { PerformanceMetrics } from './src/entities/performance-metrics.entity';

const config = getDatabaseConfig();

// Add entities to the config
config.entities = [
  User,
  Category,
  Product,
  Order,
  OrderItem,
  Review,
  PerformanceMetrics,
];

export default new DataSource(config);
