import express from "express";
import { placeOrder, getOrders, getOrderById, deleteOrder } from "../controller/order_controller.js";
import { protect } from "../middleWare/auth_middleware.js";

const orderRouter = express.Router();

// Place an order
orderRouter.post("/place-order", protect, placeOrder);

// Get all orders of logged-in user
orderRouter.get("/all-orders", protect, getOrders);

// Get single order by ID
orderRouter.get("/:id", protect, getOrderById);

// Delete an order
orderRouter.delete("/:id", protect, deleteOrder);

export default orderRouter;
