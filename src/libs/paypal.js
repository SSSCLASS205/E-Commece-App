import paypal from "@paypal/checkout-server-sdk";


const createPayPalClient = () => {
    const env =
        process.env.PAYPAL_ENV === "live"
            ? new paypal.core.LiveEnvironment(process.env.PAYPAL_CLIENT_ID, process.env.PAYPAL_CLIENT_SECRET)
            : new paypal.core.SandboxEnvironment(process.env.PAYPAL_CLIENT_ID, process.env.PAYPAL_CLIENT_SECRET);
    return new paypal.core.PayPalHttpClient(env);
};
const paypalClient = createPayPalClient();