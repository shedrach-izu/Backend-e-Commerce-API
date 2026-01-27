import express from "express";
import dotenv from "dotenv";
dotenv.config();
import cors from "cors";
import mongoose from "mongoose";
import authRouter from "./routes/auth_route.js";
import productRouter from "./routes/product_route.js";
import cartRouter from "./routes/cart_route.js";
import searchRouter from "./routes/search_route.js";
import orderRouter from "./routes/order_route.js";
import paymentRouter from "./routes/payment_route.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use((err, req, res, next) => {
  console.error("GLOBAL ERROR:", err);

  res.status(500).json({
    success: false,
    message: err.message || "Server error",
    error: err,
  });
});


app.use(cors());
app.use(express.json());

app.use("/api/user-auth", authRouter);
app.use("/api/products", productRouter);
app.use("/api/cart", cartRouter);
app.use("/api", searchRouter);
app.use("/api/orders", orderRouter);
app.use("/api/payments", paymentRouter);

const startServer = async () => {
    try{
      await mongoose.connect(process.env.MONGODB_URI);
      console.log("Connected to MongoDB");

      app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
      })
    }catch(error){
        console.log("Error starting the server:", error);
        process.exit(1);
    }
}

startServer();