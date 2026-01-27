import express from "express";
import { getCart, addToCart, removeFromCart, clearCart, updateCartItem } from "../controller/cart_controller.js";
import { protect } from "../middleWare/auth_middleware.js";

const cartRouter = express.Router();

cartRouter.post("/test", (req, res) => {
  res.json({ message: "ROUTER WORKS" });
});

cartRouter.get("/get-cart", protect, getCart); // Get user's cart
cartRouter.post("/add-to-cart", protect, addToCart);    // Add item to cart
cartRouter.patch("/remove-from-cart", protect, removeFromCart); // Remove item from cart
cartRouter.post("/clear-cart", protect, clearCart);   // Clear cart
cartRouter.put("/update-item", protect, updateCartItem); // Update cart item quantity

export default cartRouter;