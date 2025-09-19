import { faker } from '@faker-js/faker';

// Interfaces for data generation (before TypeORM entities)
export interface UserData {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  age: number;
  city: string;
  country: string;
}

export interface ProductData {
  name: string;
  description: string;
  price: number;
  category_id: number;
  stock_quantity: number;
}

export interface CategoryData {
  name: string;
  description: string;
  parent_id?: number;
}

export interface OrderData {
  user_id: number;
  total_amount: number;
  status: string;
  order_date: Date;
  shipping_address: string;
}

export interface OrderItemData {
  order_id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface ReviewData {
  user_id: number;
  product_id: number;
  rating: number;
  comment: string;
}

export class DataGenerator {
  private static readonly CITIES = [
    'New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia',
    'San Antonio', 'San Diego', 'Dallas', 'San Jose', 'Austin', 'Jacksonville',
    'Fort Worth', 'Columbus', 'Charlotte', 'San Francisco', 'Indianapolis',
    'Seattle', 'Denver', 'Washington', 'Boston', 'El Paso', 'Nashville',
    'Detroit', 'Oklahoma City', 'Portland', 'Las Vegas', 'Memphis', 'Louisville'
  ];

  private static readonly COUNTRIES = [
    'United States', 'Canada', 'United Kingdom', 'Germany', 'France',
    'Italy', 'Spain', 'Australia', 'Japan', 'South Korea', 'Brazil',
    'Mexico', 'India', 'China', 'Russia'
  ];

  private static readonly CATEGORIES = [
    'Electronics', 'Clothing', 'Books', 'Home & Garden', 'Sports',
    'Beauty', 'Automotive', 'Health', 'Toys', 'Food & Beverage'
  ];

  static generateUser(seed?: number): UserData {
    // Use seed to ensure unique generation
    if (seed !== undefined) {
      faker.seed(seed);
    }
    
    const timestamp = Date.now();
    const randomSuffix = faker.number.int({ min: 1000, max: 9999 });
    
    return {
      username: `${faker.internet.username()}_${timestamp}_${randomSuffix}`,
      email: `user_${timestamp}_${randomSuffix}@${faker.internet.domainName()}`,
      first_name: faker.person.firstName(),
      last_name: faker.person.lastName(),
      age: faker.number.int({ min: 18, max: 80 }),
      city: faker.helpers.arrayElement(this.CITIES),
      country: faker.helpers.arrayElement(this.COUNTRIES),
    };
  }

  static generateProduct(categoryId: number): ProductData {
    return {
      name: faker.commerce.productName(),
      description: faker.commerce.productDescription(),
      price: parseFloat(faker.commerce.price({ min: 10, max: 1000 })),
      category_id: categoryId,
      stock_quantity: faker.number.int({ min: 0, max: 1000 }),
    };
  }

  static generateCategory(parentId?: number): CategoryData {
    const categoryName = faker.helpers.arrayElement(this.CATEGORIES);
    return {
      name: parentId ? `${categoryName} - ${faker.commerce.department()}` : categoryName,
      description: faker.commerce.productDescription(),
      parent_id: parentId,
    };
  }

  static generateOrder(userId: number): OrderData {
    return {
      user_id: userId,
      total_amount: parseFloat(faker.commerce.price({ min: 50, max: 2000 })),
      status: faker.helpers.arrayElement(['pending', 'completed', 'cancelled']),
      order_date: faker.date.between({ from: '2020-01-01', to: '2024-01-01' }),
      shipping_address: faker.location.streetAddress(),
    };
  }

  static generateOrderItem(orderId: number, productId: number): OrderItemData {
    const quantity = faker.number.int({ min: 1, max: 10 });
    const unitPrice = parseFloat(faker.commerce.price({ min: 10, max: 500 }));
    
    return {
      order_id: orderId,
      product_id: productId,
      quantity,
      unit_price: unitPrice,
      total_price: quantity * unitPrice,
    };
  }

  static generateReview(userId: number, productId: number): ReviewData {
    return {
      user_id: userId,
      product_id: productId,
      rating: faker.number.int({ min: 1, max: 5 }),
      comment: faker.lorem.sentences(faker.number.int({ min: 1, max: 3 })),
    };
  }

  static generateBulkData(counts: {
    users: number;
    categories: number;
    products: number;
    orders: number;
    orderItems: number;
    reviews: number;
  }) {
    const data = {
      users: [] as UserData[],
      categories: [] as CategoryData[],
      products: [] as ProductData[],
      orders: [] as OrderData[],
      orderItems: [] as OrderItemData[],
      reviews: [] as ReviewData[],
    };

    // Generate users
    for (let i = 0; i < counts.users; i++) {
      data.users.push(this.generateUser(Date.now() + i));
    }

    // Generate categories
    for (let i = 0; i < counts.categories; i++) {
      data.categories.push(this.generateCategory());
    }

    // Generate products
    for (let i = 0; i < counts.products; i++) {
      const categoryId = faker.number.int({ min: 1, max: counts.categories });
      data.products.push(this.generateProduct(categoryId));
    }

    // Generate orders
    for (let i = 0; i < counts.orders; i++) {
      const userId = faker.number.int({ min: 1, max: counts.users });
      data.orders.push(this.generateOrder(userId));
    }

    // Generate order items
    for (let i = 0; i < counts.orderItems; i++) {
      const orderId = faker.number.int({ min: 1, max: counts.orders });
      const productId = faker.number.int({ min: 1, max: counts.products });
      data.orderItems.push(this.generateOrderItem(orderId, productId));
    }

    // Generate reviews
    for (let i = 0; i < counts.reviews; i++) {
      const userId = faker.number.int({ min: 1, max: counts.users });
      const productId = faker.number.int({ min: 1, max: counts.products });
      data.reviews.push(this.generateReview(userId, productId));
    }

    return data;
  }
}
