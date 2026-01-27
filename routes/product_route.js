import { createProduct, realAllProducts, editProduct, deleteProduct } from "../controller/product_controller.js";
import { protect } from "../middleWare/auth_middleware.js";
import { adminOnly } from "../middleWare/admin_middleware.js";
//import { ownerOnly } from "../middleWare/owner_middleware.js";
import express from "express";
import multer from "multer";
import path from "path";  
import cloudianry from "../config/cloudinary.js";
import { CloudinaryStorage } from "multer-storage-cloudinary";

const productRouter = express.Router()

const storage = new CloudinaryStorage({
    cloudinary: cloudianry,
    params: {
        folder: "products",
        allowed_formats: ["jpg", "png", "webp"]
    }
});

const upload = multer({ storage });

productRouter.get("/", protect, realAllProducts); // Get all products

// productRouter.post(
//   "/create", 
//   protect,           // Ensure user is logged in
//   adminOnly,         // Ensure user is admin
//   upload.single("image"), // Multer handles image file
//   createProduct
// );

productRouter.post(
  "/create",
  protect,
  adminOnly,
  (req, res, next) => {
    upload.single("image")(req, res, (err) => {
      if (err) {
        console.error("MULTER ERROR:", err);
        return next(err);
      }
      next();
    });
  },
  createProduct
);



productRouter.put(
  "/:id", 
  protect, 
  adminOnly, 
  upload.single("image"), 
  editProduct
);

productRouter.delete(
  "/:id", 
  protect, 
  adminOnly, 
  deleteProduct
);

export default productRouter;
