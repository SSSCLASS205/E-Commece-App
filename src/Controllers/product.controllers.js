// controllers/productController.js
const Product = require("../models/Product");
const redis = require("../config/redis");
const cloudinary = require('../libs/cloudinary');

// -----------------------
// CREATE PRODUCT
// -----------------------
const createProduct = async (req, res) => {
  try {
    const { name, description, price, stock, category, tags, images } = req.body;
    if (!name || price == null || stock == null || !category) {
      return res.status(400).json({ msg: "Missing required parameters" });
    }

    let imagesId = [];
    if (images && images.length) {
      for (const img of images) {
        const upload = await cloudinary.uploader.upload(img, {
          folder: "products",
          resource_type: "image",
        });
        imagesId.push(upload.public_id);
      }
    }

    const product = await Product.create({
      name,
      description,
      price,
      stock,
      category,
      tags: tags || [],
      images: imagesId,
    });

    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// -----------------------
// GET ALL PRODUCTS WITH PAGINATION, SEARCH, SORT, TAGS, STOCK
// -----------------------
const getAllProducts = async (req, res) => {
  try {
    let page = parseInt(req.query.page) || 1;
    let limit = parseInt(req.query.limit) || 10;
    let skip = (page - 1) * limit;

    const { search, category, tags, sortBy, order, inStock } = req.query;

    const filter = {};
    if (search) filter.$text = { $search: search };
    if (category) filter.category = category;
    if (tags) filter.tags = { $in: tags.split(",") };
    if (inStock === "true") filter.stock = { $gt: 0 };

    const sortOptions = {};
    if (sortBy) sortOptions[sortBy] = order === "desc" ? -1 : 1;
    else sortOptions.createdAt = -1;

    const products = await Product.find(filter)
      .sort(sortOptions)
      .skip(skip)
      .limit(limit);

    res.json({ page, limit, products });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// -----------------------
// GET SINGLE PRODUCT
// -----------------------
const getProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// -----------------------
// UPDATE PRODUCT
// -----------------------
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, stock, category, tags, images } = req.body;

    const updateData = { name, description, price, stock, category, tags };

    if (images && images.length) {
      const imagesId = [];
      for (const img of images) {
        const upload = await cloudinary.uploader.upload(img, {
          folder: "products",
          resource_type: "image",
        });
        imagesId.push(upload.public_id);
      }
      updateData.images = imagesId;
    }

    const product = await Product.findByIdAndUpdate(id, updateData, { new: true });
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// -----------------------
// DELETE PRODUCT
// -----------------------
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findByIdAndDelete(id);
    if (!product) return res.status(404).json({ error: "Product not found" });

    // Remove images from Cloudinary
    if (product.images && product.images.length) {
      for (const publicId of product.images) {
        await cloudinary.uploader.destroy(publicId);
      }
    }

    // If featured, update cache
    if (product.isFeatured) {
      const featuredProducts = await Product.find({ isFeatured: true }).sort({ updatedAt: -1 });
      await redis.set("featured_products", JSON.stringify(featuredProducts), "EX", 3600);
    }

    res.json({ message: "Product deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// -----------------------
// SET / UNSET FEATURED PRODUCT
// -----------------------
const setFeaturedProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isFeatured } = req.body;

    if (typeof isFeatured !== "boolean") {
      return res.status(400).json({ msg: "isFeatured must be boolean" });
    }

    const product = await Product.findByIdAndUpdate(id, { isFeatured }, { new: true });
    if (!product) return res.status(404).json({ msg: "Product not found" });

    // Update featured products cache immediately
    const featuredProducts = await Product.find({ isFeatured: true }).sort({ updatedAt: -1 });
    await redis.set("featured_products", JSON.stringify(featuredProducts), "EX", 3600);

    res.status(200).json({ product, cacheUpdated: true });
  } catch (err) {
    next(err);
  }
};

// -----------------------
// GET FEATURED PRODUCTS (cached)
// -----------------------
const getFeaturedProducts = async (req, res, next) => {
  try {
    const cached = await redis.get("featured_products");
    if (cached) {
      return res.status(200).json({
        products: JSON.parse(cached),
        cached: true,
      });
    }

    const products = await Product.find({ isFeatured: true }).sort({ updatedAt: -1 });
    if (!products || products.length === 0) return res.json({ message: "No featured products found" });

    await redis.set("featured_products", JSON.stringify(products), "EX", 3600);

    res.status(200).json({ products, cached: false });
  } catch (err) {
    next(err);
  }
};

// -----------------------
// GET PRODUCTS BY CATEGORY (optional shortcut)
// -----------------------
const getProductsByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const products = await Product.find({ category });
    if (!products || products.length === 0) return res.json({ message: `No products found in category: ${category}` });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  createProduct,
  getAllProducts,
  getProduct,
  updateProduct,
  deleteProduct,
  setFeaturedProduct,
  getFeaturedProducts,
  getProductsByCategory,
};
