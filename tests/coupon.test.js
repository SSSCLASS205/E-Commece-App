import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../src/app.js";
import { Coupon } from "../src/Models/Coupon.js";

let mongoServer;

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
});

describe("🧪 Coupon Controller", () => {

  it("should create a coupon successfully", async () => {
    const res = await request(app)
      .post("/api/coupon")
      .send({
        code: "SAVE20",
        discountType: "percentage",
        discountValue: 20,
        expiryDate: new Date(Date.now() + 1000 * 60 * 60 * 24), 
        usageLimit: 5
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.code).toBe("SAVE20");
    expect(res.body.discountValue).toBe(20);
  });

  it("should fail to create a coupon with missing fields", async () => {
    const res = await request(app)
      .post("/api/coupon")
      .send({ code: "SAVE10" }); 

    expect(res.statusCode).toBe(400);
    expect(res.body.msg).toBeDefined();
  });

  it("should apply a valid coupon correctly", async () => {
    const coupon = await Coupon.create({
      code: "FIXED50",
      discountType: "fixed",
      discountValue: 50,
      expiryDate: new Date(Date.now() + 1000 * 60 * 60 * 24),
      usageLimit: 10
    });

    const res = await request(app)
      .post("/api/coupon/apply")
      .send({
        code: "FIXED50",
        total: 200
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.discount).toBe(50);
    expect(res.body.newTotal).toBe(150);
  });

  it("should return error for invalid coupon code", async () => {
    const res = await request(app)
      .post("/api/coupon/apply")
      .send({
        code: "NOTEXIST",
        total: 200
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.msg).toBeDefined();
  });

  it("should delete a coupon successfully", async () => {
    const coupon = await Coupon.create({
      code: "DELME",
      discountType: "fixed",
      discountValue: 10,
      expiryDate: new Date(Date.now() + 1000 * 60 * 60 * 24),
      usageLimit: 1
    });

    const res = await request(app)
      .delete(`/api/coupon/${coupon._id}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.msg).toBe("Coupon deleted");
  });

});
