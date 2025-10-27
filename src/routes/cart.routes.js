import express from 'express';
import {
  addToCart,
  removeFromCart,
  getCart,
  updateQuantity,
  clearCart,
} from '../Controllers/cart.controllers.js';
import { authenticateUser } from '../Middlewares/isAuth.js';

const router = express.Router();

router.get('/', authenticateUser, getCart);
router.post('/add/:productId/:quantity', authenticateUser, addToCart);
router.delete('/remove/:productId', authenticateUser, removeFromCart);
router.put('/update', authenticateUser, updateQuantity);
router.delete('/clear', authenticateUser, clearCart);

export default router;