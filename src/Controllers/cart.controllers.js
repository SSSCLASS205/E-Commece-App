import Cart from '../Models/Cart.js';
import Product from '../Models/Product.js';

export const addToCart = async (req, res, next) => {
  try {
    const quantity = parseInt(req.params.quantity);
    const productId = req.params.productId;
    const user = req.user;

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ msg: 'Product not found' });

    let cart = await Cart.findOne({ userId: user._id });

    const item = {
      productId,
      quantity,
      price: product.price * quantity,
    };

    if (!cart) {
      cart = await Cart.create({ userId: user._id, items: [item] });
      return res.status(200).json(cart);
    }

    const idx = cart.items.findIndex((i) => i.productId.toString() === productId);

    if (idx === -1) {
      cart.items.push(item);
    } else {
      cart.items[idx].quantity += quantity;
      cart.items[idx].price = product.price * cart.items[idx].quantity;
    }

    await cart.save();
    return res.status(200).json(cart);
  } catch (err) {
    next(err);
  }
};

export const removeFromCart = async (req, res, next) => {
  try {
    const productId = req.params.productId;
    const user = req.user;
    let cart = await Cart.findOne({ userId: user._id });

    if (!cart) return res.status(400).json({ msg: "You don't have a cart" });

    cart.items = cart.items.filter((val) => val.productId.toString() !== productId);

    await cart.save();
    return res.status(200).json(cart);
  } catch (err) {
    next(err);
  }
};

export const getCart = async (req, res, next) => {
  try {
    const user = req.user;
    const cart = await Cart.findOne({ userId: user._id }).populate('items.productId');
    if (!cart) return res.status(200).json({ items: [], total: 0 });

    const total = cart.items.reduce((sum, item) => sum + item.price, 0);

    res.json({ cart, total });
  } catch (err) {
    next(err);
  }
};

export const updateQuantity = async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;
    const user = req.user;

    let cart = await Cart.findOne({ userId: user._id });
    if (!cart) return res.status(404).json({ msg: 'Cart not found' });

    const item = cart.items.find((i) => i.productId.toString() === productId);
    if (!item) return res.status(404).json({ msg: 'Product not in cart' });

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ msg: 'Product not found' });

    item.quantity = quantity;
    item.price = product.price * quantity;

    await cart.save();
    res.json(cart);
  } catch (err) {
    next(err);
  }
};

export const clearCart = async (req, res, next) => {
  try {
    const user = req.user;
    let cart = await Cart.findOne({ userId: user._id });
    if (!cart) return res.status(404).json({ msg: 'Cart not found' });

    cart.items = [];
    await cart.save();

    res.json({ msg: 'Cart cleared' });
  } catch (err) {
    next(err);
  }
};

