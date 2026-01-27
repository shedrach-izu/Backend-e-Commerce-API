import express from "express";
import {
  initializePayment,
  verifyPayment,
  paystackWebhook,
  retryPayment,
  refundPayment
} from "../controller/payment_controller.js";
import { protect } from "../middleWare/auth_middleware.js";

const paymentRouter = express.Router();

// Initialize payment for an order
// paymentRouter.post("/initialize", protect, (req, res) => {
//   console.log("USER:", req.user);
//   res.json({ ok: true, user: req.user });
// });
paymentRouter.post("/initialize", protect, initializePayment);

// Verify payment by reference (manual callback)
paymentRouter.get("/verify/:reference", protect, verifyPayment);

// Retry a failed/unpaid payment
paymentRouter.post("/retry", protect, retryPayment);

// Refund a payment (admin only ideally)
paymentRouter.post("/refund/:paymentId", protect, refundPayment);

// Paystack webhook (no auth, Paystack server calls this)
paymentRouter.post("/webhook", paystackWebhook);

export default paymentRouter;
