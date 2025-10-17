import { Router } from "express";
import { 
  SignUp, 
  logIn, 
  logOut, 
  verifyOtp, 
  resendOtp, 
  ResetPassword, 
  passwordChange, 
  refreshAccessToken 
} from "../controllers/auth.controller.js";
import { authenticateUser } from "../middleware/authenticateUser.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";

const router = Router();

// Public routes
router.post("/signup", SignUp);
router.post("/login", logIn);
router.post("/verify-otp/:id", verifyOtp);
router.post("/resend-otp/:id/:typeOfEmail", resendOtp);
router.post("/reset-password", ResetPassword);
router.post("/password-change", passwordChange);
router.post("/refresh-token", refreshAccessToken);

// Protected routes
router.post("/logout", authenticateUser, logOut);

// Example protected route for specific roles
router.get(
  "/admin-only",
  authenticateUser,
  authorizeRoles("admin"),
  (req, res) => {
    res.json({ msg: "Hello Admin" });
  }
);

export default router;
