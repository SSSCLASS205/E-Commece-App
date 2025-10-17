class PaymentMethod {
    constructor(order, transaction) {
        this.order = order;
        this.transaction = transaction;
    }

    async pay() {
        throw new Error("Method must be implemented by subclass");
    }
}



export default PaymentMethod;