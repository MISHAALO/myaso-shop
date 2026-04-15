import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertProductSchema, insertOrderSchema, insertOrderItemSchema } from "@shared/schema";
import { z } from "zod";

export function registerRoutes(httpServer: Server, app: Express) {
  // === STATS ===
  app.get("/api/stats", (_req, res) => {
    res.json(storage.getStats());
  });

  // === USERS ===
  app.get("/api/users", (_req, res) => {
    const users = storage.getUsers().map(u => ({ ...u, passwordHash: undefined }));
    res.json(users);
  });

  app.get("/api/users/:id", (req, res) => {
    const user = storage.getUserById(Number(req.params.id));
    if (!user) return res.status(404).json({ error: "Пользователь не найден" });
    res.json({ ...user, passwordHash: undefined });
  });

  app.post("/api/users", (req, res) => {
    const parsed = insertUserSchema.safeParse({
      ...req.body,
      passwordHash: req.body.passwordHash || "placeholder",
      createdAt: new Date().toISOString(),
    });
    if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
    const existing = storage.getUserByEmail(parsed.data.email);
    if (existing) return res.status(409).json({ error: "Email уже используется" });
    const user = storage.createUser(parsed.data);
    res.status(201).json({ ...user, passwordHash: undefined });
  });

  app.patch("/api/users/:id", (req, res) => {
    const user = storage.updateUser(Number(req.params.id), req.body);
    if (!user) return res.status(404).json({ error: "Пользователь не найден" });
    res.json({ ...user, passwordHash: undefined });
  });

  app.delete("/api/users/:id", (req, res) => {
    storage.deleteUser(Number(req.params.id));
    res.json({ ok: true });
  });

  // === PRODUCTS ===
  app.get("/api/products", (_req, res) => {
    res.json(storage.getProducts());
  });

  app.get("/api/products/:id", (req, res) => {
    const p = storage.getProductById(Number(req.params.id));
    if (!p) return res.status(404).json({ error: "Товар не найден" });
    res.json(p);
  });

  app.post("/api/products", (req, res) => {
    const parsed = insertProductSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
    res.status(201).json(storage.createProduct(parsed.data));
  });

  app.patch("/api/products/:id", (req, res) => {
    const p = storage.updateProduct(Number(req.params.id), req.body);
    if (!p) return res.status(404).json({ error: "Товар не найден" });
    res.json(p);
  });

  app.delete("/api/products/:id", (req, res) => {
    storage.deleteProduct(Number(req.params.id));
    res.json({ ok: true });
  });

  // === ORDERS ===
  app.get("/api/orders", (_req, res) => {
    const orders = storage.getOrders();
    const users = storage.getUsers();
    const usersMap = Object.fromEntries(users.map(u => [u.id, u.name]));
    res.json(orders.map(o => ({ ...o, userName: usersMap[o.userId] || "—" })));
  });

  app.get("/api/orders/:id", (req, res) => {
    const order = storage.getOrderById(Number(req.params.id));
    if (!order) return res.status(404).json({ error: "Заказ не найден" });
    const items = storage.getOrderItems(order.id);
    const user = storage.getUserById(order.userId);
    res.json({ ...order, items, userName: user?.name });
  });

  app.get("/api/users/:id/orders", (req, res) => {
    const orders = storage.getOrdersByUser(Number(req.params.id));
    const ordersWithItems = orders.map(o => ({
      ...o,
      items: storage.getOrderItems(o.id),
    }));
    res.json(ordersWithItems);
  });

  app.post("/api/orders", (req, res) => {
    const { items, ...orderData } = req.body;
    const parsed = insertOrderSchema.safeParse({
      ...orderData,
      createdAt: new Date().toISOString(),
    });
    if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
    const order = storage.createOrder(parsed.data);
    if (Array.isArray(items)) {
      for (const item of items) {
        storage.createOrderItem({ ...item, orderId: order.id });
      }
    }
    res.status(201).json(order);
  });

  app.patch("/api/orders/:id/status", (req, res) => {
    const { status } = req.body;
    if (!status) return res.status(400).json({ error: "status required" });
    const order = storage.updateOrderStatus(Number(req.params.id), status);
    if (!order) return res.status(404).json({ error: "Заказ не найден" });
    res.json(order);
  });
}
