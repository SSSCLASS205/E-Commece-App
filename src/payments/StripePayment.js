import PaymentMethod from '../payments/PaymentMethod'
import stripe from "../libs/stripe.js";

class StripePayment extends PaymentMethod {
    async pay() {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: (this.order.currency || "usd").toLowerCase(),
              unit_amount: Math.round(this.order.total * 100),
              product_data: { name: `Order ${this.order._id}` },
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        metadata: { orderId: this.order._id.toString() },
        success_url: `${process.env.FRONTEND_URL}/payments/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${process.env.FRONTEND_URL}/payments/cancel`,
      });
  
      this.transaction.meta = { stripeSessionId: session.id };
      await this.transaction.save();
  
      return session;
    }
}  


export default StripePayment;