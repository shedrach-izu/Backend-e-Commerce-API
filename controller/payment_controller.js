import axios from "axios";
import Payment from "../models/payment_schema.js";
import Order from "../models/order_schema.js";

const PAYSTACK_BASE_URL = "https://api.paystack.co";

/**
 * INITIALIZE PAYMENT
 * Creates a payment record and gets Paystack checkout URL
 */
export const initializePayment = async (req, res) => {
  console.log("INIT PAYMENT BODY:", req.body);
console.log("USER:", req.user);

  try {
    const { orderId } = req.body;
    const userId = req.user.id;

    if (!orderId) {
      return res.status(400).json({ message: "Order ID is required" });
    }

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.status === "completed") {
      return res.status(400).json({ message: "Order already paid" });
    }

    console.log("ORDER:", order);
console.log("TOTAL PRICE:", order.totalPrice);

    const amountInKobo = Math.round(Number(order.totalPrice) * 100);

    if (!Number.isInteger(amountInKobo) || amountInKobo <= 0) {
      return res.status(400).json({
        message: "Invalid payment amount",
        amountInKobo
      });
    }


    // Create payment record
    const payment = await Payment.create({
      order: order._id,
      user: userId,
      provider: "paystack",
      reference: `PAY_${Date.now()}_${order._id}`,
      amount: order.totalPrice * 100,
      status: "pending"
    });

    // Initialize Paystack
    const response = await axios.post(
      `${PAYSTACK_BASE_URL}/transaction/initialize`,
      {
        email: req.user.email,
        amount: amountInKobo, // kobo
        reference: payment.reference
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );

    res.status(200).json({
      authorizationUrl: response.data.data.authorization_url,
      reference: payment.reference
    });
  } catch (error) {
    console.log("INIT PAYMENT ERROR:", error.response?.data || error.message);
    //res.status(500).json({ message: "Payment initialization failed" });
    res.status(500).json({
  message: "Payment initialization failed",
  error: error.response?.data || error.message
});

  }
};

/**
 * VERIFY PAYMENT (manual or frontend callback)
 */
export const verifyPayment = async (req, res) => {
  try {
    const { reference } = req.params;

    const payment = await Payment.findOne({ reference }).populate("order");

    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    const response = await axios.get(
      `${PAYSTACK_BASE_URL}/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`
        }
      }
    );

    if (response.data.data.status !== "success") {
      payment.status = "failed";
      payment.rawResponse = response.data;
      await payment.save();

      return res.status(400).json({ message: "Payment not successful" });
    }

    // Update payment & order
    payment.status = "success";
    payment.rawResponse = response.data;
    await payment.save();

    payment.order.status = "completed";
    payment.order.paymentStatus = "paid";
    await payment.order.save();

    res.status(200).json({
      message: "Payment verified successfully",
      payment
    });
  } catch (error) {
    console.log("VERIFY PAYMENT ERROR:", error.response?.data || error.message);
    res.status(500).json({ message: "Payment verification failed" });
  }
};

/**
 * PAYSTACK WEBHOOK (server-to-server)
 */
export const paystackWebhook = async (req, res) => {
  try {
    const event = req.body;

    if (event.event !== "charge.success") {
      return res.sendStatus(200);
    }

    const reference = event.data.reference;

    const payment = await Payment.findOne({ reference }).populate("order");

    if (!payment) {
      return res.sendStatus(200);
    }

    payment.status = "success";
    payment.rawResponse = event;
    await payment.save();

    payment.order.status = "completed";
    payment.order.paymentStatus = "paid";
    await payment.order.save();

    res.sendStatus(200);
  } catch (error) {
    console.log("WEBHOOK ERROR:", error.message);
    res.sendStatus(500);
  }
};

export const retryPayment = async (req, res) => {
  try {
    const { orderId } = req.body;
    const userId = req.user.id;

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.paymentStatus === "paid") {
      return res.status(400).json({ message: "Order already paid" });
    }

    const amountInKobo = Math.round(Number(order.totalPrice) * 100);

    if (!Number.isInteger(amountInKobo) || amountInKobo <= 0) {
      return res.status(400).json({
        message: "Invalid payment amount",
        amountInKobo
      });
    }

    // Create new payment attempt
    const payment = await Payment.create({
      order: order._id,
      user: userId,
      provider: "paystack",
      reference: `PAY_${Date.now()}_${order._id}`,
      amount: order.totalPrice,
      status: "pending"
    });

    const response = await axios.post(
      `${PAYSTACK_BASE_URL}/transaction/initialize`,
      {
        email: req.user.email,
        amount: amountInKobo,  // kobo
        reference: payment.reference
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`
        }
      }
    );

    res.status(200).json({
      authorizationUrl: response.data.data.authorization_url,
      reference: payment.reference
    });
  } catch (error) {
    console.log("RETRY PAYMENT ERROR:", error.message);
    res.status(500).json({ message: "Retry payment failed" });
  }
};


export const refundPayment = async (req, res) => {
  try {
    const { paymentId } = req.params;

    const payment = await Payment.findById(paymentId).populate("order");

    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    if (payment.status !== "success") {
      return res.status(400).json({ message: "Only successful payments can be refunded" });
    }

    await axios.post(
      `${PAYSTACK_BASE_URL}/refund`,
      { transaction: payment.reference },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`
        }
      }
    );

    payment.status = "refunded";
    await payment.save();

    payment.order.status = "refunded";
    payment.order.paymentStatus = "refunded";
    await payment.order.save();

    res.status(200).json({ message: "Refund initiated successfully" });
  } catch (error) {
    console.log("REFUND ERROR:", error.message);
    res.status(500).json({ message: "Refund failed" });
  }
};
