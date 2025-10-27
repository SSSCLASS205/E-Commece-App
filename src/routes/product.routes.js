import express from "express";
import productController from "../Controllers/product.controllers.js";
import { authenticateUser, authorizeRoles } from "../middlewares/auth";

const router = express.Router();

router.get("/", productController.getAllProducts); 
router.get("/featured", productController.getFeaturedProducts);
router.get("/category/:category", productController.getProductsByCategory); 
router.get("/:id", productController.getProduct);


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

export default router;
