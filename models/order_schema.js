import mongoose from "mongoose";

function generateOrderId () {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let id = "";

    for(let i = 0; i < 6; i++){
        //id += chars.charAt(Math.floor(Math.random() * chars.length));
        id += chars[Math.floor(Math.random() * chars.length)];
    }

    return `#${id}`
}

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  orderId: { type: String, default: generateOrderId, unique: true },
  items: [
    {
      product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
      quantity: { type: Number, required: true },
      price: { type: Number, required: true } // price at time of purchase
    }
  ],
  totalPrice: { type: Number, required: true },
  status: { type: String, enum: ["pending", "paid", "shipped", "completed", "cancelled"], default: "pending" },
  paymentStatus: { type: String, enum: ["pending", "paid", "refunded"], default: "pending" },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

const Order = mongoose.model("Order", orderSchema)

export default Order
