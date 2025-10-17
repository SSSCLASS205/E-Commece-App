export default {
    checkout: {
      sessions: {
        create: jest.fn().mockResolvedValue({
          id: "fake_session_123",
          url: "https://stripe.com/fake-checkout",
        }),
      },
    },
    webhooks: {
      constructEvent: jest.fn((body, sig, secret) => ({
        type: "checkout.session.completed",
        data: { object: { metadata: { orderId: "123" } } },
      })),
    },
  };
  