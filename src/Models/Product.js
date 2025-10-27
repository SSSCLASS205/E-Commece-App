import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const productSchema = new Schema(
  {
    name: { type: String, required: true },
    description: { type: String },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0 },
    category: { type: String, required: true, index: true },
    tags: { type: [String], default: [] },
    imagesId: { type: [String], default: [] },
    isFeatured: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text' });

export default model('Product', productSchema);