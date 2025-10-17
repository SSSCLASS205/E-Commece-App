import PaymentMethod from '../payments/PaymentMethod'

class COD extends PaymentMethod {
    async pay() {
        this.order.status = "processing";
        await this.order.save();

        this.transaction.status = "success";
        this.transaction.processedAt = new Date();
        await this.transaction.save();

        return { message: "Order placed with Cash on Delivery" };
    }
}

export default COD;