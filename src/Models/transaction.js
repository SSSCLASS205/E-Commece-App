const { Schema, model } = mongoose;


const transactionSchema = new Schema({
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    amount: { type: Number, required: true },
    method: { type: String, enum: ["card", "paypal", "cod"], required: true },
    status: { type: String, enum: ["pending", "success", "failed", "refunded"], default: "pending" },
    meta: { type: Schema.Types.Mixed },
    processedAt: Date
}, { timestamps: true });

export const Transaction = model("Transaction", transactionSchema);