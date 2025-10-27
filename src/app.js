import express from 'express';
import cookieParser from 'cookie-parser';
import connectToDatabase from './libs/connect.js';
import cors from 'cors';
import authRoute from './routes/auth.routes.js';
import cartRouter from './routes/cart.routes.js';
import paymentRouter from './routes/payment.routes.js';
import couponRouter from './routes/coupon.routes.js';
import productRouter from './routes/product.routes.js';
import orderRouter from './routes/order.routes.js';

const host = process.env.HOST ?? 'localhost';
const port = process.env.PORT ? Number(process.env.PORT) : 7001;

const app = express();


app.use(express.json());
app.use(cookieParser());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || '*',
    credentials: true,
  })
);

app.use('/api/auth', authRoute);
app.use('/api/order', orderRouter);
app.use('/api/cart', cartRouter);
app.use('/api/payment', paymentRouter);
app.use('/api/product', productRouter);
app.use('/api/coupon', couponRouter);

async function startService() {
  try {
    await connectToDatabase();
    app.listen(port, host, () => {
      console.log(`[ready] http://${host}:${port}`);
    });
  } catch (error) {
    console.error('Failed to connect to database:', error.message);
    process.exit(1);
  }
}

startService();

export default app;