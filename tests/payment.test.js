import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../src/app.js";
import Order from "../src/Models/Order.js";
import { Transaction } from "../src/Models/Transaction.js";
import User from "../src/Models/Users.js";

jest.mock("../src/libs/stripe.js");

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

  testUser = user;
});

const createTestOrder = async (status = "pending") => {
  const order = await Order.create({
    userId: testUser._id,
    total: 100,
    status,
    items: [],
  });
  return order;
};

describe("🧪 Payment API Integration", () => {

  it("should initiate Stripe payment successfully", async () => {
    const order = await createTestOrder();

    const res = await request(app)
      .post("/api/payment/initiate")
      .send({ orderId: order._id, paymentMethod: "stripe" });

    expect(res.statusCode).toBe(200);
    expect(res.body.url).toBe("https://stripe.com/fake-checkout");
    expect(res.body.transactionId).toBeDefined();

    const transaction = await Transaction.findById(res.body.transactionId);
    expect(transaction).not.toBeNull();
    expect(transaction.status).toBe("pending");
  });

  it("should handle Stripe webhook and update order status to processing", async () => {
    const order = await createTestOrder();

    const body = JSON.stringify({
      type: "checkout.session.completed",
      data: { object: { metadata: { orderId: order._id.toString() }, id: "sess_123" } },
    });

    const res = await request(app)
      .post("/api/payment/webhook")
      .set("stripe-signature", "fake-signature")
      .send(body);

    expect(res.statusCode).toBe(200);
    expect(res.body.received).toBe(true);

    const updatedOrder = await Order.findById(order._id);
    expect(updatedOrder.status).toBe("processing");
  });

  it("should return 404 when initiating payment for non-existent order", async () => {
    const fakeId = new mongoose.Types.ObjectId();

    const res = await request(app)
      .post("/api/payment/initiate")
      .send({ orderId: fakeId, paymentMethod: "stripe" });

    expect(res.statusCode).toBe(404);
    expect(res.body.msg).toBe("Order not found");
  });

  it("should return 400 when initiating payment for order not pending", async () => {
    const order = await createTestOrder("processing");

    const res = await request(app)
      .post("/api/payment/initiate")
      .send({ orderId: order._id, paymentMethod: "stripe" });

    expect(res.statusCode).toBe(400);
    expect(res.body.msg).toBe("Order not pending");
  });

  it("should return 400 for unsupported payment method", async () => {
    const order = await createTestOrder();

    const res = await request(app)
      .post("/api/payment/initiate")
      .send({ orderId: order._id, paymentMethod: "paypal" });

    expect(res.statusCode).toBe(400);
    expect(res.body.msg).toBe("Unsupported payment method");
  });

  it("should return 400 if Stripe webhook signature is invalid", async () => {
    const body = JSON.stringify({
      type: "checkout.session.completed",
      data: { object: { metadata: { orderId: "anyid" }, id: "sess_123" } },
    });

    const stripe = require("../src/libs/stripe.js").default;
    stripe.webhooks.constructEvent.mockImplementationOnce(() => {
      throw new Error("Invalid signature");
    });

    const res = await request(app)
      .post("/api/payment/webhook")
      .set("stripe-signature", "invalid-signature")
      .send(body);

    expect(res.statusCode).toBe(400);
    expect(res.text).toMatch(/Webhook Error: Invalid signature/);
  });
});
