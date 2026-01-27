import Product from "../models/product_schema.js";


export const searchProducts = async (req, res) => {
  try {
    const { title, description, category } = req.query;

    if (!title && !description && !category) {
      return res.status(400).json({ message: "Search query is required" });
    }

    // Build dynamic $or array based on provided params
    const orConditions = [];

    if (title) orConditions.push({ title: { $regex: title, $options: "i" } });
    if (description) orConditions.push({ description: { $regex: description, $options: "i" } });
    if (category) orConditions.push({ category: { $regex: category, $options: "i" } });

    const products = await Product.find({ $or: orConditions });

    if (!products || products.length === 0) {
      return res.status(404).json({ message: "No products found" });
    }

    res.status(200).json(products);

  } catch (error) {
    console.log("Search error:", error);
    res.status(500).json({ message: error.message });
  }
};


// export const searchProducts = async (req, res) => {
//   try {
//     const { title, description, category } = req.query; // e.g., /products/search?query=chair

//     if (!title && !description && !category) {
//       return res.status(400).json({ message: "Search query is required" });
//     }

//     const products = await Product.find({
//       $or: [
//         { title: { $regex: query, $options: "i" } },
//         { description: { $regex: query, $options: "i" } }
//       ]
//     });

//     if (!products || products.length === 0) {
//       return res.status(404).json({ message: "No products found" });
//     }

//     res.status(200).json(products);
//   } catch (error) {
//     console.log(error);
//     res.status(500).json({ message: error.message });
//   }
// };


