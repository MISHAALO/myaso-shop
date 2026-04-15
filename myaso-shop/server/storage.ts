import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, desc } from "drizzle-orm";
import {
  users, products, orders, orderItems,
  type User, type InsertUser,
  type Product, type InsertProduct,
  type Order, type InsertOrder,
  type OrderItem, type InsertOrderItem,
} from "@shared/schema";

const sqlite = new Database("myaso.db");
const db = drizzle(sqlite);

// Ensure tables exist
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    address TEXT,
    role TEXT NOT NULL DEFAULT 'customer',
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    price_per_kg REAL NOT NULL,
    unit TEXT NOT NULL DEFAULT 'кг',
    stock REAL NOT NULL DEFAULT 0,
    image_emoji TEXT DEFAULT '🥩',
    active INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'новый',
    total REAL NOT NULL,
    note TEXT,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity REAL NOT NULL,
    price_per_kg REAL NOT NULL,
    subtotal REAL NOT NULL
  );
`);

// Seed demo data if empty
const userCount = sqlite.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number };
if (userCount.c === 0) {
  const now = new Date().toISOString();
  sqlite.exec(`
    INSERT INTO users (name, email, phone, address, role, password_hash, created_at) VALUES
      ('Иван Петров', 'ivan@example.com', '+7 900 111-22-33', 'ул. Мясная, 5', 'customer', 'hash1', '${now}'),
      ('Мария Сидорова', 'maria@example.com', '+7 900 444-55-66', 'пр. Советский, 12', 'customer', 'hash2', '${now}'),
      ('Алексей Кузнецов', 'alex@example.com', '+7 900 777-88-99', 'ул. Ленина, 3', 'customer', 'hash3', '${now}'),
      ('Ольга Новикова', 'olga@example.com', '+7 901 222-33-44', 'ул. Пушкина, 7', 'customer', 'hash4', '${now}'),
      ('Сергей Волков', 'sergey@example.com', '+7 902 333-44-55', 'ул. Гагарина, 1', 'customer', 'hash5', '${now}'),
      ('Администратор', 'admin@myasoshop.ru', '+7 800 100-00-00', '', 'admin', 'adminHash', '${now}');

    INSERT INTO products (name, category, description, price_per_kg, unit, stock, image_emoji, active) VALUES
      ('Стейк Рибай', 'говядина', 'Мраморная говядина, откорм зерном 120 дней', 2800, 'кг', 25.5, '🥩', 1),
      ('Говяжий фарш', 'говядина', 'Свежемолотый, 20% жирность', 650, 'кг', 40.0, '🍖', 1),
      ('Вырезка говяжья', 'говядина', 'Нежнейший отруб для медальонов', 1800, 'кг', 15.0, '🥩', 1),
      ('Свиная шея', 'свинина', 'Идеально для шашлыка', 450, 'кг', 60.0, '🐷', 1),
      ('Свиные рёбра', 'свинина', 'Мясистые рёбра для гриля', 380, 'кг', 35.0, '🍖', 1),
      ('Свиной окорок', 'свинина', 'Бескостный, для запекания', 520, 'кг', 28.0, '🥓', 1),
      ('Куриная грудка', 'птица', 'Охлаждённая, без кожи', 280, 'кг', 80.0, '🐔', 1),
      ('Куриные бёдра', 'птица', 'Сочные, на кости', 220, 'кг', 90.0, '🍗', 1),
      ('Утка целая', 'птица', 'Фермерская, охлаждённая', 550, 'кг', 12.0, '🦆', 1),
      ('Баранья нога', 'баранина', 'Молодой барашек, охлаждённый', 1200, 'кг', 10.0, '🐑', 1),
      ('Бараньи рёбра', 'баранина', 'Корейка, для гриля', 980, 'кг', 8.0, '🍖', 1),
      ('Говяжья печень', 'субпродукты', 'Свежая, охлаждённая', 320, 'кг', 20.0, '🫀', 1),
      ('Куриные сердечки', 'субпродукты', 'Маринованные для шашлыка', 180, 'кг', 30.0, '❤️', 1);

    INSERT INTO orders (user_id, status, total, note, created_at) VALUES
      (1, 'выполнен', 4200.00, 'Доставка к 18:00', '2026-04-01T10:00:00.000Z'),
      (1, 'выполнен', 1760.00, NULL, '2026-04-08T14:30:00.000Z'),
      (2, 'выполнен', 2750.00, 'Позвонить за час', '2026-04-05T09:15:00.000Z'),
      (3, 'в обработке', 3640.00, NULL, '2026-04-14T11:00:00.000Z'),
      (4, 'новый', 1400.00, 'Без свинины', '2026-04-15T08:30:00.000Z'),
      (2, 'выполнен', 960.00, NULL, '2026-04-10T16:00:00.000Z'),
      (5, 'выполнен', 5600.00, 'Корпоратив', '2026-04-12T12:00:00.000Z');

    INSERT INTO order_items (order_id, product_id, quantity, price_per_kg, subtotal) VALUES
      (1, 1, 1.0, 2800, 2800),
      (1, 7, 5.0, 280, 1400),
      (2, 4, 2.0, 450, 900),
      (2, 5, 2.0, 380, 760),
      (2, 13, 0.5, 180, 90),
      (3, 1, 0.5, 2800, 1400),
      (3, 4, 3.0, 450, 1350),
      (4, 2, 4.0, 650, 2600),
      (4, 10, 0.5, 1200, 600),
      (4, 12, 1.0, 320, 320),
      (4, 13, 0.66, 180, 120),
      (5, 8, 3.0, 220, 660),
      (5, 12, 1.5, 320, 480),
      (5, 13, 1.0, 180, 180),
      (6, 7, 3.0, 280, 840),
      (6, 13, 0.66, 180, 119),
      (7, 1, 2.0, 2800, 5600);
  `);
}

export interface IStorage {
  // Users
  getUsers(): User[];
  getUserById(id: number): User | undefined;
  getUserByEmail(email: string): User | undefined;
  createUser(data: InsertUser): User;
  updateUser(id: number, data: Partial<InsertUser>): User | undefined;
  deleteUser(id: number): void;

  // Products
  getProducts(): Product[];
  getProductById(id: number): Product | undefined;
  createProduct(data: InsertProduct): Product;
  updateProduct(id: number, data: Partial<InsertProduct>): Product | undefined;
  deleteProduct(id: number): void;

  // Orders
  getOrders(): Order[];
  getOrdersByUser(userId: number): Order[];
  getOrderById(id: number): Order | undefined;
  createOrder(data: InsertOrder): Order;
  updateOrderStatus(id: number, status: string): Order | undefined;

  // Order items
  getOrderItems(orderId: number): (OrderItem & { productName: string })[];
  createOrderItem(data: InsertOrderItem): OrderItem;

  // Dashboard stats
  getStats(): { totalUsers: number; totalOrders: number; totalRevenue: number; topProducts: { name: string; qty: number }[] };
}

export const storage: IStorage = {
  getUsers() {
    return db.select().from(users).all();
  },
  getUserById(id) {
    return db.select().from(users).where(eq(users.id, id)).get();
  },
  getUserByEmail(email) {
    return db.select().from(users).where(eq(users.email, email)).get();
  },
  createUser(data) {
    return db.insert(users).values({ ...data, createdAt: new Date().toISOString() }).returning().get();
  },
  updateUser(id, data) {
    return db.update(users).set(data).where(eq(users.id, id)).returning().get();
  },
  deleteUser(id) {
    db.delete(users).where(eq(users.id, id)).run();
  },

  getProducts() {
    return db.select().from(products).all();
  },
  getProductById(id) {
    return db.select().from(products).where(eq(products.id, id)).get();
  },
  createProduct(data) {
    return db.insert(products).values(data).returning().get();
  },
  updateProduct(id, data) {
    return db.update(products).set(data).where(eq(products.id, id)).returning().get();
  },
  deleteProduct(id) {
    db.delete(products).where(eq(products.id, id)).run();
  },

  getOrders() {
    return db.select().from(orders).orderBy(desc(orders.createdAt)).all();
  },
  getOrdersByUser(userId) {
    return db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt)).all();
  },
  getOrderById(id) {
    return db.select().from(orders).where(eq(orders.id, id)).get();
  },
  createOrder(data) {
    return db.insert(orders).values({ ...data, createdAt: new Date().toISOString() }).returning().get();
  },
  updateOrderStatus(id, status) {
    return db.update(orders).set({ status }).where(eq(orders.id, id)).returning().get();
  },

  getOrderItems(orderId) {
    const rows = sqlite.prepare(`
      SELECT oi.*, p.name as product_name
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
    `).all(orderId) as any[];
    return rows.map(r => ({
      id: r.id,
      orderId: r.order_id,
      productId: r.product_id,
      quantity: r.quantity,
      pricePerKg: r.price_per_kg,
      subtotal: r.subtotal,
      productName: r.product_name,
    }));
  },
  createOrderItem(data) {
    return db.insert(orderItems).values(data).returning().get();
  },

  getStats() {
    const totalUsers = (sqlite.prepare("SELECT COUNT(*) as c FROM users WHERE role='customer'").get() as any).c;
    const totalOrders = (sqlite.prepare("SELECT COUNT(*) as c FROM orders").get() as any).c;
    const totalRevenue = (sqlite.prepare("SELECT COALESCE(SUM(total),0) as s FROM orders WHERE status='выполнен'").get() as any).s;
    const topProducts = sqlite.prepare(`
      SELECT p.name, SUM(oi.quantity) as qty
      FROM order_items oi JOIN products p ON oi.product_id = p.id
      GROUP BY p.id ORDER BY qty DESC LIMIT 5
    `).all() as { name: string; qty: number }[];
    return { totalUsers, totalOrders, totalRevenue, topProducts };
  },
};
