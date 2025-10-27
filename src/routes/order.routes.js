import express from 'express';
import {
  createOrder,
  getUserOrders,
  getOrder,
  updateOrderStatus,
  deleteOrder,
} from '../Controllers/order.controllers.js';
import { authenticateUser } from '../Middlewares/isAuth.js';
import { authorizeRoles } from '../Middlewares/authRole.js';

const router = express.Router();

router.post('/', authenticateUser, createOrder);
router.get('/', authenticateUser, getUserOrders);
router.get('/:id', authenticateUser, getOrder);
router.put('/:id/status', authenticateUser, authorizeRoles('admin'), updateOrderStatus);
router.delete('/:id', authenticateUser, authorizeRoles('admin'), deleteOrder);

export default router;