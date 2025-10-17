class PaymentGateway {
    constructor(paymentMethod) {
      this.paymentMethod = paymentMethod;
    }
  
    async initialize() {
      return await this.paymentMethod.pay();
    }
  }