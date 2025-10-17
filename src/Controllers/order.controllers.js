import Order from "../Models/Order.js";
import Cart from "../Models/Cart.js";
import { Coupon } from "../Models/Coupon.js";
import Product from "../Models/Product.js";
import { validateAndApplyCoupon } from '../utlis/helper.js'


export const createOrder = async (req, res) => {
    try {
        const user = req.user;
        const { couponCode, shippingAddress } = req.body;

        const cart = await Cart.findOne({ userId: user._id }).populate("items.productId", "name price stock");
        if (!cart || cart.items.length === 0) {
            return res.status(400).json({ msg: "Cart is empty" });
        }

        let total = 0;
        const bulkOps = [];

        for (const item of cart.items) {
            const product = item.productId;
            if (!product) {
                return res.status(404).json({ msg: "Product not found" });
            }

            if (product.stock < item.quantity) {
                return res.status(400).json({ msg: `Not enough stock for ${product.name}` });
            }

            total += product.price * item.quantity;

            bulkOps.push({
                updateOne: {
                    filter: { _id: product._id },
                    update: { $inc: { stock: -item.quantity } },
                },
            });
        }

        let discount = 0;
        let coupon = null;
        let finalTotal = total;

        if (couponCode) {
            const applied = await validateAndApplyCoupon(couponCode, total);
            if (applied) {
                coupon = applied.coupon;
                discount = applied.discount;
                finalTotal = applied.newTotal;
            }
        }

        if (bulkOps.length > 0) {
            await Product.bulkWrite(bulkOps);
        }

        const orderItems = cart.items.map(item => ({
            productId: item.productId._id,
            quantity: item.quantity,
            price: item.productId.price,
        }));

        const order = await Order.create({
            userId: user._id,
            items: orderItems,
            total,
            discount,
            finalTotal,
            couponId: coupon ? coupon._id : null,
            shippingAddress,
            status: "pending",
        });

        cart.items = [];
        await cart.save();

        res.status(201).json(order);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: err.message });
    }
};


export const getUserOrders = async (req, res) => {
    try {
        const user = req.user;
        const orders = await Order.find({ userId: user._id }).sort({ createdAt: -1 });
        res.json(orders);
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
};

export const getOrder = async (req, res) => {
    try {
        const { id } = req.params;
        const order = await Order.findById(id).populate("items.productId");
        if (!order) return res.status(404).json({ msg: "Order not found" });
        res.status(200).json(order);
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
};


export const updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const order = await Order.findByIdAndUpdate(id, { status }, { new: true });
        if (!order) return res.status(404).json({ msg: "Order not found" });

        res.json(order);
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
};

export const deleteOrder = async (req, res) => {
    try {
        const { id } = req.params;
        const order = await Order.findByIdAndDelete(id);
        if (!order) return res.status(404).json({ msg: "Order not found" });
        res.status(200).json({ msg: "Order deleted" });
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
};
