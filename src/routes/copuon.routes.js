import express from 'express';
import {
  createCoupon,
  getCoupons,
  getCoupon,
  updateCoupon,
  deleteCoupon,
  applyCoupon,
} from '../Controllers/coupon.controllers.js';
import { authenticateUser } from '../Middlewares/isAuth.js';

const router = express.Router();

router.post('/', authenticateUser, createCoupon);
router.get('/', getCoupons);
router.get('/:id', getCoupon);
router.put('/:id', authenticateUser, updateCoupon);
router.delete('/:id', authenticateUser, deleteCoupon);

router.post('/apply', authenticateUser, applyCoupon);

export default router;