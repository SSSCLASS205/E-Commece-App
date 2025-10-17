import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../src/app.js";
import User from "../src/Models/Users.js";
import Order from "../src/Models/Order.js";
import Product from "../src/Models/Product.js";
import Cart from "../src/Models/Cart.js";

jest.mock("../src/middleware/authMiddleware.js", () => ({
  authMiddleware: (req, res, next) => {
    req.user = { _id: global.testUserId };
    next();
  },
}));

jest.mock("../src/middleware/authRole.js", () => ({
  authorizeRoles: (req, res, next) => {
    next();
  },
}));

let mongoServer;
let testUser;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri, { dbName: "test" });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  await mongoose.connection.db.dropDatabase();

  const user = await User.create({
    email: "testuser@gmail.com",
    password: "1234567",
    username: "amr",
    birthDate: new Date("2005-04-10"),
  });

  global.testUserId = user._id;
  testUser = user;
});

const createTestProductAndCart = async () => {
  const product = await Product.create({
    name: "iPhone 13",
    price: 20000,
    stock: 10,
    category: "phones",
  });

  const cart = await Cart.create({
    userId: testUser._id,
    items: [
      { productId: product._id, quantity: 2, price: product.price },
    ],
  });

  return { product, cart };
};

describe("🧪 Order API Integration", () => {

  it("should create an order successfully", async () => {
    await createTestProductAndCart();

    const res = await request(app)
      .post("/api/order")
      .send({ couponCode: null, shippingAddress: "123 Street" });

    expect(res.statusCode).toBe(201);
    expect(res.body._id).toBeDefined();

    const order = await Order.findOne({ userId: testUser._id });
    expect(order).not.toBeNull();
    expect(order.status).toBe("pending");
  });

  it("should get all user orders successfully", async () => {
    await Order.create({ userId: testUser._id, total: 100, status: "pending", items: [] });

    const res = await request(app).get("/api/order");

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0].userId).toBe(String(testUser._id));
  });

  it("should get a specific order successfully", async () => {
    const order = await Order.create({
      userId: testUser._id,
      total: 100,
      status: "pending",
      items: [],
    });

    const res = await request(app).get(`/api/order/${order._id}`);

    expect(res.statusCode).toBe(200);
    expect(res.body._id).toBe(String(order._id));
  });

  it("should update order status successfully", async () => {
    const order = await Order.create({
      userId: testUser._id,
      total: 100,
      status: "pending",
      items: [],
    });

    const res = await request(app)
      .put(`/api/order/${order._id}/status`)
      .send({ status: "completed" });

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("completed");

    const updated = await Order.findById(order._id);
    expect(updated.status).toBe("completed");
  });

  it("should delete an order successfully", async () => {
    const order = await Order.create({
      userId: testUser._id,
      total: 100,
      status: "pending",
      items: [],
    });

    const res = await request(app).delete(`/api/order/${order._id}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.msg).toBe("Order deleted");

    const deleted = await Order.findById(order._id);
    expect(deleted).toBeNull();
  });

  it("should fail to create order when cart is empty", async () => {
    const res = await request(app)
      .post("/api/order")
      .send({ couponCode: null, shippingAddress: "123 Street" });

    expect(res.statusCode).toBe(400);
    expect(res.body.msg).toBe("Cart is empty");
  });

  it("should return 404 when getting non-existent order", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app).get(`/api/order/${fakeId}`);

    expect(res.statusCode).toBe(404);
    expect(res.body.msg).toBe("Order not found");
  });

  it("should return 404 when updating non-existent order", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .put(`/api/order/${fakeId}/status`)
      .send({ status: "completed" });

    expect(res.statusCode).toBe(404);
    expect(res.body.msg).toBe("Order not found");
  });

  it("should return 404 when deleting non-existent order", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app).delete(`/api/order/${fakeId}`);

    expect(res.statusCode).toBe(404);
    expect(res.body.msg).toBe("Order not found");
  });
});
