import Coupon from '../Models/Coupon.js';
import { validateAndApplyCoupon } from '../utils/helper.js';

export const createCoupon = async (req, res, next) => {
  try {
    const { code, discountType, discountValue, expiryDate, usageLimit } = req.body;

    if (!code || !discountType || !discountValue || !expiryDate) {
      return res.status(400).json({ msg: 'Missing parameters' });
    }

    if (!['percentage', 'fixed'].includes(discountType)) {
      return res.status(400).json({ msg: 'Invalid discountType' });
    }

    const coupon = await Coupon.create({
      code,
      discountType,
      discountValue,
      expiryDate,
      usageLimit: usageLimit || 1,
    });

    res.status(201).json(coupon);
  } catch (err) {
    next(err);
  }
};

export const getCoupons = async (req, res, next) => {
  try {
    const coupons = await Coupon.find();
    res.json(coupons);
  } catch (err) {
    next(err);
  }
};

export const getCoupon = async (req, res, next) => {
  try {
    const { id } = req.params;
    const coupon = await Coupon.findById(id);
    if (!coupon) return res.status(404).json({ msg: 'Coupon not found' });
    res.json(coupon);
  } catch (err) {
    next(err);
  }
};

export const updateCoupon = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { code, discountType, discountValue, expiryDate, usageLimit, usedCount, isActive } = req.body;

    const coupon = await Coupon.findByIdAndUpdate(
      id,
      { code, discountType, discountValue, expiryDate, usageLimit, usedCount, isActive },
      { new: true }
    );

    if (!coupon) return res.status(404).json({ msg: 'Coupon not found' });
    res.json(coupon);
  } catch (err) {
    next(err);
  }
};

export const deleteCoupon = async (req, res, next) => {
  try {
    const { id } = req.params;
    const coupon = await Coupon.findByIdAndDelete(id);
    if (!coupon) return res.status(404).json({ msg: 'Coupon not found' });
    res.json({ msg: 'Coupon deleted' });
  } catch (err) {
    next(err);
  }
};

export const applyCoupon = async (req, res, next) => {
  try {
    const { code, total } = req.body;
    const { coupon, discount, newTotal } = await validateAndApplyCoupon(code, total);
    res.json({
      msg: 'Coupon applied',
      originalTotal: total,
      discount,
      newTotal,
    });
  } catch (err) {
    next(err);
  }
};