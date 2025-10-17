import express from "express";
import { initiatePayment, stripeWebhook } from "../controllers/paymentController.js";

const router = express.Router();

router.post("/initiate", initiatePayment);
router.post("/webhook", express.raw({ type: "application/json" }), stripeWebhook);

export default router;
