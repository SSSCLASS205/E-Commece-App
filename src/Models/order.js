import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const orderSchema = new Schema(
    {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        items: [
            {
                productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
                quantity: { type: Number, required: true },
                price: { type: Number, required: true },
            },
        ],
        total: { type: Number, required: true },
        discount: { type: Number, default: 0 },
        finalTotal: { type: Number },
        couponId: { type: Schema.Types.ObjectId, ref: 'Coupon' },
        shippingAddress: {
            street: String,
            city: String,
            zip: String,
            country: String,
        },
        status: {
            type: String,
            enum: ['pending', 'processing', 'shipped', 'delivered', 'canceled'],
            default: 'pending',
            index: true,
        },
    },
    { timestamps: true }
);

export default model('Order', orderSchema);