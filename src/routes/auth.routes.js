import { Router } from 'express';
import {
  SignUp,
  logIn,
  logOut,
  verifyOtp,
  resendOtp,
  ResetPassword,
  passwordChange,
  refreshAccessToken,
} from '../Controllers/auth.controllers.js';
import { authenticateUser } from '../Middlewares/isAuth.js';
import { authorizeRoles } from '../Middlewares/authRole.js';

const router = Router();

router.post('/signup', SignUp);
router.post('/login', logIn);
router.post('/verify-otp/:id', verifyOtp);
router.post('/resend-otp/:id/:typeOfEmail', resendOtp);
router.post('/reset-password', ResetPassword);
router.post('/password-change', passwordChange);
router.post('/refresh-token', refreshAccessToken);

router.post('/logout', authenticateUser, logOut);

router.get(
  '/admin-only',
  authenticateUser,
  authorizeRoles('admin'),
  (req, res) => {
    res.json({ msg: 'Hello Admin' });
  }
);

export default router;
