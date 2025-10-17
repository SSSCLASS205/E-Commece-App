import express from "express";
import {
    createCoupon,
    getCoupons,
    getCoupon,
    updateCoupon,
    deleteCoupon,
    applyCoupon
} from "../Controllers/couponController.js";
import { authMiddleware } from "../Middleware/authMiddleware.js";

const router = express.Router();

// CRUD
router.post("/", authMiddleware, createCoupon);
router.get("/", getCoupons);
router.get("/:id", getCoupon);
router.put("/:id", authMiddleware, updateCoupon);
router.delete("/:id", authMiddleware, deleteCoupon);

// Apply coupon
router.post("/apply", authMiddleware, applyCoupon);

export default router;
