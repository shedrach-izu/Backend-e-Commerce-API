import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    provider: {
      type: String,
      enum: ["paystack", "flutterwave", "paypal"],
      required: true
    },

    reference: {
      type: String,
      required: true,
      unique: true
    },

    amount: {
      type: Number,
      required: true
    },

    currency: {
      type: String,
      default: "NGN"
    },

    status: {
      type: String,
      enum: ["pending", "success", "failed", "cancelled", "paid", "shipped"],
      default: "pending"
    },

    rawResponse: {
      type: Object // store gateway response
    }
  },
  { timestamps: true }
);

export default mongoose.model("Payment", paymentSchema);
