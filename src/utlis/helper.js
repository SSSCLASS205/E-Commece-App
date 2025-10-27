import { compileEmail } from './emails/compile.js';
import redis from '../libs/redis.js';
import crypto from 'crypto';
import { transporter } from '../libs/email.js';
import Coupon from '../Models/Coupon.js';

export const sendEmail = async (userEmail, html) => {
  await transporter.sendMail({
    from: '"E-Commerce App" <no-reply@yourdomain.com>',
    to: userEmail,
    subject: 'Verify your account',
    html,
  });
};

export const setCookie = (res, name, value) => {
  const options = {
    sameSite: 'lax',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
  };

  if (name === 'refreshToken') {
    res.cookie(name, value, { ...options, maxAge: 7 * 24 * 60 * 60 * 1000 });
  }

  if (name === 'accessToken') {
    res.cookie(name, value, { ...options, maxAge: 15 * 60 * 1000 });
  }
};

export const sendOTP = async (id, typeOfEmail, userEmail) => {
  const otpCode = Math.floor(1000 + Math.random() * 9000).toString();

  await verifyRestriction(id);

  await redis.set(`OtpCode:${id}`, otpCode, { EX: 60 * 5 });

  const cntOfRequested = Number((await redis.get(`NumberOfSends:${id}`)) || 0) + 1;
  await redis.set(`NumberOfSends:${id}`, cntOfRequested, { EX: 60 * 30 });

  const html = compileEmail(typeOfEmail, { otpCode });
  await sendEmail(userEmail, html);
};

export const sendResetPassword = async (id, typeOfEmail, userEmail) => {
  const sessionId = crypto.randomBytes(32).toString('hex');
  await redis.set(`resetPassword:${id}`, sessionId, { EX: 60 * 5 });

  const resetLink = `https://yourdomain.com/reset-password?sessionId=${sessionId}&id=${id}`;
  const html = compileEmail(typeOfEmail, { resetLink });

  await sendEmail(userEmail, html);
};

export const verifyRestriction = async (id) => {
  const sends = Number((await redis.get(`NumberOfSends:${id}`)) || 0);
  if (sends >= 3) throw new Error('Exceeded request limit, try again after 30 minutes');

  const wrongs = Number((await redis.get(`NumberOfWrong:${id}`)) || 0);
  if (wrongs >= 3) throw new Error('Your email has been temporarily banned');
};

export const validateAndApplyCoupon = async (code, total) => {
  const coupon = await Coupon.findOne({ code, isActive: true });
  if (!coupon) throw new Error('Invalid coupon');
  if (coupon.expiryDate < new Date()) throw new Error('Coupon expired');
  if (coupon.usedCount >= coupon.usageLimit) throw new Error('Coupon usage limit reached');

  let discount = 0;
  if (coupon.discountType === 'percentage') {
    discount = (total * coupon.discountValue) / 100;
  } else {
    discount = coupon.discountValue;
  }

  const newTotal = Math.max(total - discount, 0);
  coupon.usedCount += 1;
  await coupon.save();

  return { coupon, discount, newTotal };
};

