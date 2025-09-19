import { typeormConnection } from '../database/typeorm-connection';
import { DataGenerator } from '../utils/dataGenerator';
import { User } from '../entities/user.entity';
import { Category } from '../entities/category.entity';
import { Product } from '../entities/product.entity';
import { Order } from '../entities/order.entity';
import { OrderItem } from '../entities/order-item.entity';
import { Review } from '../entities/review.entity';

export class DataSeeder {
  async seedData(sampleSize: number): Promise<void> {
    console.log(`Starting data seeding for sample size: ${sampleSize}`);
    
    const counts = {
      users: Math.floor(sampleSize * 0.3),
      categories: Math.floor(sampleSize * 0.02),
      products: Math.floor(sampleSize * 0.2),
      orders: Math.floor(sampleSize * 0.25),
      orderItems: Math.floor(sampleSize * 0.4),
      reviews: Math.floor(sampleSize * 0.15)
    };

    const data = DataGenerator.generateBulkData(counts);

    try {
      const manager = await typeormConnection.getManager();
      
      await manager.transaction(async (transactionalEntityManager) => {
        // Insert users
        console.log(`Inserting ${counts.users} users...`);
        const userEntities = data.users.map(userData => {
          const user = new User();
          user.username = userData.username;
          user.email = userData.email;
          user.firstName = userData.first_name;
          user.lastName = userData.last_name;
          user.age = userData.age;
          user.city = userData.city;
          user.country = userData.country;
          return user;
        });
        await transactionalEntityManager.save(User, userEntities);

        // Insert categories
        console.log(`Inserting ${counts.categories} categories...`);
        const categoryEntities = data.categories.map(categoryData => {
          const category = new Category();
          category.name = categoryData.name;
          category.description = categoryData.description;
          return category;
        });
        await transactionalEntityManager.save(Category, categoryEntities);

        // Insert products
        console.log(`Inserting ${counts.products} products...`);
        const productEntities = data.products.map(productData => {
          const product = new Product();
          product.name = productData.name;
          product.description = productData.description;
          product.price = productData.price;
          product.categoryId = productData.category_id;
          product.stockQuantity = productData.stock_quantity;
          return product;
        });
        await transactionalEntityManager.save(Product, productEntities);

        // Insert orders
        console.log(`Inserting ${counts.orders} orders...`);
        const orderEntities = data.orders.map(orderData => {
          const order = new Order();
          order.userId = orderData.user_id;
          order.totalAmount = orderData.total_amount;
          order.status = orderData.status as any;
          order.orderDate = orderData.order_date;
          order.shippingAddress = orderData.shipping_address;
          return order;
        });
        await transactionalEntityManager.save(Order, orderEntities);

        // Insert order items
        console.log(`Inserting ${counts.orderItems} order items...`);
        const orderItemEntities = data.orderItems.map(itemData => {
          const orderItem = new OrderItem();
          orderItem.orderId = itemData.order_id;
          orderItem.productId = itemData.product_id;
          orderItem.quantity = itemData.quantity;
          orderItem.unitPrice = itemData.unit_price;
          orderItem.totalPrice = itemData.total_price;
          return orderItem;
        });
        await transactionalEntityManager.save(OrderItem, orderItemEntities);

        // Insert reviews
        console.log(`Inserting ${counts.reviews} reviews...`);
        const reviewEntities = data.reviews.map(reviewData => {
          const review = new Review();
          review.userId = reviewData.user_id;
          review.productId = reviewData.product_id;
          review.rating = reviewData.rating;
          review.comment = reviewData.comment;
          return review;
        });
        await transactionalEntityManager.save(Review, reviewEntities);
      });

      console.log(`Data seeding completed successfully for sample size: ${sampleSize}`);
    } catch (error) {
      console.error('Error seeding data:', error);
      throw error;
    }
  }

  async getDataStats(): Promise<any[]> {
    const manager = await typeormConnection.getManager();
    
    const userCount = await manager.count(User);
    const categoryCount = await manager.count(Category);
    const productCount = await manager.count(Product);
    const orderCount = await manager.count(Order);
    const orderItemCount = await manager.count(OrderItem);
    const reviewCount = await manager.count(Review);

    return [
      { table_name: 'users', row_count: userCount },
      { table_name: 'categories', row_count: categoryCount },
      { table_name: 'products', row_count: productCount },
      { table_name: 'orders', row_count: orderCount },
      { table_name: 'order_items', row_count: orderItemCount },
      { table_name: 'reviews', row_count: reviewCount },
    ];
  }

  async truncateAllTables(): Promise<void> {
    try {
      // Use raw SQL to truncate tables in correct order (respecting foreign key constraints)
      await typeormConnection.executeQuery('TRUNCATE TABLE performance_metrics RESTART IDENTITY CASCADE');
      await typeormConnection.executeQuery('TRUNCATE TABLE reviews RESTART IDENTITY CASCADE');
      await typeormConnection.executeQuery('TRUNCATE TABLE order_items RESTART IDENTITY CASCADE');
      await typeormConnection.executeQuery('TRUNCATE TABLE orders RESTART IDENTITY CASCADE');
      await typeormConnection.executeQuery('TRUNCATE TABLE products RESTART IDENTITY CASCADE');
      await typeormConnection.executeQuery('TRUNCATE TABLE categories RESTART IDENTITY CASCADE');
      await typeormConnection.executeQuery('TRUNCATE TABLE users RESTART IDENTITY CASCADE');
      
      console.log('All tables truncated successfully');
    } catch (error) {
      console.error('Error truncating tables:', error);
      throw error;
    }
  }
}
