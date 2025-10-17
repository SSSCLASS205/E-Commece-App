// routes/product.routes.js
const express = require("express");
const router = express.Router();
const productController = require("../controllers/productController");
const { authenticateUser, authorizeRoles } = require("../middlewares/auth");

// -----------------------
// PUBLIC ROUTES
// -----------------------
router.get("/", productController.getAllProducts); // GET all products with filters/pagination
router.get("/featured", productController.getFeaturedProducts); // GET featured products (cached)
router.get("/category/:category", productController.getProductsByCategory); // GET products by category
router.get("/:id", productController.getProduct); // GET single product

// -----------------------
// PROTECTED ROUTES (admin/seller)
// -----------------------
router.post(
    "/",
    authenticateUser,
    authorizeRoles("admin", "seller"),
    productController.createProduct
);

router.put(
    "/:id",
    authenticateUser,
    authorizeRoles("admin", "seller"),
    productController.updateProduct
);

router.delete(
    "/:id",
    authenticateUser,
    authorizeRoles("admin", "seller"),
    productController.deleteProduct
);

router.patch(
    "/:id/featured",
    authenticateUser,
    authorizeRoles("admin"),
    productController.setFeaturedProduct
);

module.exports = router;
    