import express from "express";
import { addToCart, removeFromCart, getCart, updateQuantity, clearCart } from "../Controllers/cartController.js";
import { authMiddleware } from "../Middleware/authMiddleware.js";

const router = express.Router();

// Get user cart
router.get("/", authMiddleware, getCart);

// Add to cart
// Example: POST /cart/add/PRODUCT_ID/QUANTITY
router.post("/add/:productId/:quantity", authMiddleware, addToCart);

// Remove from cart
// Example: DELETE /cart/remove/PRODUCT_ID
router.delete("/remove/:productId", authMiddleware, removeFromCart);

// Update quantity
// Example: PUT /cart/update  (body: { productId, quantity })
router.put("/update", authMiddleware, updateQuantity);

// Clear cart
// Example: DELETE /cart/clear
router.delete("/clear", authMiddleware, clearCart);

export default router;
