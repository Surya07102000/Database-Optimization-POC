# TypeORM Integration Guide

This document outlines the complete TypeORM integration for the Database Optimization POC, enabling support for multiple database systems and modern ORM patterns.

## 🎯 Integration Overview

The project has been successfully migrated from raw PostgreSQL queries to TypeORM, providing:

- **Multi-Database Support**: PostgreSQL, MySQL, MariaDB, SQLite, SQL Server, Oracle
- **Entity-Based Architecture**: TypeORM entities with decorators and relationships
- **Migration Support**: Database schema versioning and migrations
- **Type Safety**: Full TypeScript support with entity typing
- **Connection Pooling**: Built-in connection management
- **Query Builder**: Advanced query building capabilities

## 🏗️ Architecture Changes

### Before (Raw Queries)
```typescript
// Old approach with raw queries
const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
```

### After (TypeORM)
```typescript
// New approach with TypeORM
const userRepository = await typeormConnection.getRepository(User);
const user = await userRepository.findOne({ where: { email } });
```

## 📁 File Structure

```
src/
├── config/
│   └── database.ts              # Flexible database configuration
├── database/
│   ├── typeorm-connection.ts    # TypeORM connection manager
│   └── connection.ts            # Legacy connection (deprecated)
├── entities/                    # TypeORM entities
│   ├── user.entity.ts
│   ├── category.entity.ts
│   ├── product.entity.ts
│   ├── order.entity.ts
│   ├── order-item.entity.ts
│   ├── review.entity.ts
│   └── performance-metrics.entity.ts
├── services/                    # Updated services using TypeORM
│   ├── dataSeeder.ts
│   ├── indexOptimizer.ts
│   ├── queryOptimizer.ts
│   ├── performanceTester.ts
│   └── schemaOptimizer.ts
└── app.ts                       # Updated Express app
```

## 🔧 Configuration

### Environment Variables

The `.env` file now supports multiple database types:

```env
# Database Configuration
# Supported types: postgres, mysql, mariadb, sqlite, mssql, oracle
DB_TYPE=postgres
DB_HOST=localhost
DB_PORT=5432
DB_NAME=optimization_poc
DB_USER=postgres
DB_PASSWORD=your_password_here

# SSL Configuration (optional)
DB_SSL=false

# Connection Pool Configuration (optional)
DB_POOL_MAX=20
DB_IDLE_TIMEOUT=30000
DB_CONNECTION_TIMEOUT=2000

# For SQLite only
# DB_PATH=./database.sqlite
```

### Database-Specific Configurations

The system automatically applies database-specific configurations:

- **PostgreSQL**: SSL support, connection pooling
- **MySQL/MariaDB**: Connection limits, timeouts
- **SQLite**: File path configuration
- **SQL Server**: Encryption, trust certificates
- **Oracle**: Advanced connection options

## 🏛️ Entity Architecture

### User Entity Example
```typescript
@Entity('users')
@Index(['email'], { unique: true })
@Index(['username'], { unique: true })
@Index(['age'])
@Index(['city'])
@Index(['country'])
@Index(['city', 'country'])
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  username: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 50 })
  firstName: string;

  @Column({ type: 'varchar', length: 50 })
  lastName: string;

  @Column({ type: 'int' })
  age: number;

  @Column({ type: 'varchar', length: 50 })
  city: string;

  @Column({ type: 'varchar', length: 50 })
  country: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @OneToMany(() => Order, order => order.user)
  orders: Order[];

  @OneToMany(() => Review, review => review.user)
  reviews: Review[];
}
```

### Key Features
- **Decorators**: Entity, Column, Index, PrimaryGeneratedColumn
- **Relationships**: OneToMany, ManyToOne, OneToOne
- **Indexes**: Composite indexes, unique constraints
- **Timestamps**: Automatic created/updated timestamps
- **Validation**: Built-in column validation

## 🔄 Migration System

### CLI Commands
```bash
# Generate migration from entity changes
npm run migration:generate -- src/migrations/InitialMigration

# Run pending migrations
npm run migration:run

# Revert last migration
npm run migration:revert

# Sync schema (development only)
npm run schema:sync

# Drop all tables (dangerous!)
npm run schema:drop
```

### Migration Example
```typescript
import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialMigration1234567890123 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" SERIAL NOT NULL,
        "username" character varying(50) NOT NULL,
        "email" character varying(100) NOT NULL,
        "firstName" character varying(50) NOT NULL,
        "lastName" character varying(50) NOT NULL,
        "age" integer NOT NULL,
        "city" character varying(50) NOT NULL,
        "country" character varying(50) NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_users_username" UNIQUE ("username"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "PK_users" PRIMARY KEY ("id")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
```

## 🚀 Usage Examples

### Basic Operations
```typescript
// Get repository
const userRepository = await typeormConnection.getRepository(User);

// Create user
const user = new User();
user.username = 'john_doe';
user.email = 'john@example.com';
await userRepository.save(user);

// Find users
const users = await userRepository.find({ where: { age: MoreThan(18) } });

// Update user
await userRepository.update({ id: 1 }, { city: 'New York' });

// Delete user
await userRepository.delete({ id: 1 });
```

### Advanced Queries
```typescript
// Query builder
const users = await userRepository
  .createQueryBuilder('user')
  .leftJoinAndSelect('user.orders', 'order')
  .where('user.age > :age', { age: 18 })
  .andWhere('user.city = :city', { city: 'New York' })
  .orderBy('user.createdAt', 'DESC')
  .getMany();

// Raw queries (when needed)
const result = await typeormConnection.executeQuery(
  'SELECT * FROM users WHERE age BETWEEN $1 AND $2',
  [18, 65]
);
```

### Transactions
```typescript
const manager = await typeormConnection.getManager();

await manager.transaction(async (transactionalEntityManager) => {
  // Create user
  const user = new User();
  user.username = 'jane_doe';
  await transactionalEntityManager.save(user);

  // Create order
  const order = new Order();
  order.userId = user.id;
  await transactionalEntityManager.save(order);
});
```

## 🔍 Performance Optimizations

### Index Management
```typescript
// Indexes are defined in entities
@Index(['email'], { unique: true })
@Index(['city', 'country'])
@Index(['age'])
```

### Query Optimization
```typescript
// Use select to limit columns
const users = await userRepository.find({
  select: ['id', 'username', 'email'],
  where: { city: 'New York' }
});

// Use relations to avoid N+1 queries
const users = await userRepository.find({
  relations: ['orders', 'reviews'],
  where: { age: MoreThan(18) }
});
```

## 🛠️ Development Workflow

### 1. Setup
```bash
# Install dependencies
npm install

# Setup environment
npm run setup

# Build project
npm run build
```

### 2. Database Operations
```bash
# Start development server
npm run dev

# Run migrations
npm run migration:run

# Generate new migration
npm run migration:generate -- src/migrations/AddNewFeature
```

### 3. Testing
```bash
# Run performance tests
npm run test:performance

# Run demo
npm run demo
```

## 🔧 Troubleshooting

### Common Issues

#### 1. Connection Errors
```
Error: Connection failed
```
**Solution**: Check database credentials and ensure the database server is running.

#### 2. Migration Conflicts
```
Error: Migration already exists
```
**Solution**: Delete conflicting migration files or use different names.

#### 3. Entity Not Found
```
Error: Entity not found
```
**Solution**: Ensure entities are properly imported in the TypeORM configuration.

#### 4. Decorator Issues
```
Error: Decorator not found
```
**Solution**: Ensure `experimentalDecorators` and `emitDecoratorMetadata` are enabled in tsconfig.json.

### Debug Mode
```typescript
// Enable query logging
const config = getDatabaseConfig();
config.logging = true;
```

## 📊 Benefits of TypeORM Integration

### 1. **Type Safety**
- Compile-time type checking
- IntelliSense support
- Reduced runtime errors

### 2. **Database Agnostic**
- Easy switching between database systems
- Consistent API across different databases
- Automatic query translation

### 3. **Advanced Features**
- Built-in migrations
- Connection pooling
- Query optimization
- Relationship management

### 4. **Developer Experience**
- Entity-based development
- Automatic schema synchronization
- Rich query builder
- Transaction support

### 5. **Performance**
- Connection pooling
- Query caching
- Lazy loading
- Eager loading optimization

## 🚀 Next Steps

### Production Considerations
1. **Use migrations** instead of synchronize in production
2. **Configure connection pooling** based on your load
3. **Enable query logging** for monitoring
4. **Set up database backups** and recovery procedures
5. **Monitor performance** with built-in metrics

### Advanced Features
1. **Custom repositories** for complex business logic
2. **Subscribers** for entity lifecycle events
3. **Custom column types** for specialized data
4. **Query caching** for frequently accessed data
5. **Database sharding** for large-scale applications

## 📚 Resources

- [TypeORM Documentation](https://typeorm.io/)
- [Entity Decorators](https://typeorm.io/#/entities)
- [Relationships](https://typeorm.io/#/relations)
- [Migrations](https://typeorm.io/#/migrations)
- [Query Builder](https://typeorm.io/#/select-query-builder)

The TypeORM integration provides a robust, scalable, and maintainable foundation for database operations while maintaining all the optimization features of the original POC.
