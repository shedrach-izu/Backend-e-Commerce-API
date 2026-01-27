import express from "express";
import { searchProducts } from "../controller/search_controller.js";

const searchRouter = express.Router();

// Public search route
searchRouter.get("/search", searchProducts);

export default searchRouter;
