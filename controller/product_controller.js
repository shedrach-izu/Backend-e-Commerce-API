import Product from "../models/product_schema.js";
// import cloudinary from "../config/cloudinary.js";
// import streamifier from "streamifier";

export const createProduct = async (req, res) => {
  try {
    // 1️⃣ Log inputs safely (VERY IMPORTANT for debugging)
    console.log("REQ BODY:", req.body);
    console.log("REQ FILE:", req.file);

    const { title, description, price, category, stock } = req.body;

    // 2️⃣ Validate required fields explicitly
    if (!title || !description || !category) {
      return res.status(400).json({
        message: "Title, description, and category are required",
      });
    }

    if (price === undefined || isNaN(Number(price))) {
      return res.status(400).json({
        message: "Valid price is required",
      });
    }

    if (stock === undefined || isNaN(Number(stock))) {
      return res.status(400).json({
        message: "Valid stock is required",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Product image is required",
      });
    }

    // 3️⃣ Create product (Product.create already saves — no need to call save())
    const product = await Product.create({
      title: title.trim(),
      description: description.trim(),
      price: Number(price),
      category: category.trim(),
      stock: Number(stock),
      image: req.file.path, // cloudinary URL or disk path
    });

    // 4️⃣ Success response
    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
    });

  } catch (error) {
    // 5️⃣ Always log full error
    console.error("CREATE PRODUCT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create product",
      error: error.message,
    });
  }
};


// export const createProduct = async (req, res) => {
//     try {
//         const { title, description, price, category, stock} = req.body;

//         //console.log("BODY:", req.body);
//         //console.log("FILE:", req.file);

//         if(!title || !description || !price || !category || !stock || !req.file){
//             return res.status(400).json({message: "All fields required"})
//         }

//         const product = await Product.create({
//             title: title.trim(),
//             description: description.trim(),
//             price: Number(price),
//             image: req.file.path,
//             category: category.trim(),
//             stock: Number(stock)
//         })

//         await product.save();

//         res.status(201).json(product)
//     } catch (error) {
//         console.log(error);
//         res.status(500).json({message: error.message})
//     }
// }


// export const createProduct = async (req, res) => {
//     try {
//         const { title, description, price, category, stock} = req.body;

//         console.log("BODY:", req.body);
//         console.log("FILE:", req.file);

//         if(!title || !description || !price || !category || !stock || !req.file){
//             return res.status(400).json({message: "All fields required"})
//         }

//         const product = await Product.create({
//             title: title.trim(),
//             description: description.trim(),
//             price: Number(price),
//             image: req.file.path,
//             category: category.trim(),
//             stock: Number(stock)
//         })

//         res.status(201).json(product)
//     } catch (error) {
//         console.log(error);
//         res.status(500).json({message: error.message})
//     }
// }




export const realAllProducts = async (req, res) => {
    try {
        const products = await Product.find();

        if(!products || products.length === 0){
            return res.status(404).json({message: "No product found"})
        }

        res.status(200).json(products)
    } catch (error) {
        console.log(error);
        res.status(500).json({message: error.message})
    }
}


export const editProduct = async (req, res) => {
    try {
        const id = req.params.id;

        const product = await Product.findById(id);

        if(!product){
            return res.status(404).json({message: "Product not found"})
        }

        const { ...updates } = req.body;
        if(req.file) updates.image = req.file.path;

        const updatedProduct = await Product.findByIdAndUpdate(id, updates, { new: true })

        res.status(200).json(updatedProduct)
    } catch (error) {
        console.log(error);
        res.status(500).json({message: error.message})
    }
}


export const deleteProduct = async (req, res) => {
    try {
        const id = req.params.id;

        const product = await Product.findById(id);

        if(!product){
            return res.status(404).json({message: "Product not found!"})
        }

        await Product.findByIdAndDelete(id);

        res.status(204).json({message: "Product deleted successfully"})
    } catch (error) {
        console.log(error);
        res.status(500).json({message: error.message})
    }
}