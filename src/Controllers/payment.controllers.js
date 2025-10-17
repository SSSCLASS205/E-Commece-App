import stripe from "../libs/stripe.js";
import Order from "../Models/Order.js";
import { Transaction } from "../Models/Transaction.js";

import StripePayment from '../payments/StripePayment.js'
import PaymentGateway from '../payments/PaymentGateway.js'
import COD from '../payments/COD.js'


export const initiatePayment = async (req, res) => {
  try {
    const { orderId, paymentMethod } = req.body;

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ msg: "Order not found" });
    if (order.status !== "pending")
      return res.status(400).json({ msg: "Order not pending" });

    const transaction = await Transaction.create({
      orderId: order._id,
      amount: order.total,
      method: paymentMethod,
      status: "pending",
    });

    let payment;
    let gateway;

    switch (paymentMethod) {
      case "cod":
        payment = new COD(order, transaction);
        gateway = new PaymentGateway(payment);
        await gateway.initialize();
        return res.json({ msg: "Order placed with Cash on Delivery" });

      case "stripe":
        payment = new StripePayment(order, transaction);
        gateway = new PaymentGateway(payment);
        const session = await gateway.initialize();
        return res
          .status(200)
          .json({ url: session.url, transactionId: transaction._id });

      default:
        return res.status(400).json({ msg: "Unsupported payment method" });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: err.message });
  }
};

export const stripeWebhook = async (req, res) => {
  const sig = req.headers["stripe-signature"];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error(err);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  const session = event.data.object;

  try {
    if (event.type === "checkout.session.completed") {
      const orderId = session.metadata.orderId;
      const order = await Order.findById(orderId);
      if (order) {
        order.status = "processing";
        await order.save();
      }

      await Transaction.findOneAndUpdate(
        { "meta.stripeSessionId": session.id },
        { status: "success", processedAt: new Date() }
      );
    }

    if (
      event.type === "checkout.session.expired" ||
      event.type === "payment_intent.payment_failed"
    ) {
      await Transaction.findOneAndUpdate(
        { "meta.stripeSessionId": session.id },
        { status: "failed", processedAt: new Date() }
      );

      const orderId = session.metadata?.orderId;
      if (orderId) {
        await Order.findByIdAndUpdate(orderId, { status: "failed" });
      }
    }

    res.json({ received: true });
  } catch (err) {
    console.error(err);
    res.status(500).send("Webhook handling failed");
  }
};
